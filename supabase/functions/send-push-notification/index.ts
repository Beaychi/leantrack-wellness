import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface PushRequest {
  title: string;
  body: string;
  icon?: string;
  tag?: string;
  subscriptionId?: string;
}

// Generate VAPID JWT for Web Push authentication
async function generateVapidJwt(endpoint: string, vapidPrivateKey: string, vapidPublicKey: string): Promise<string> {
  const audience = new URL(endpoint).origin;
  const expiration = Math.floor(Date.now() / 1000) + 12 * 60 * 60; // 12 hours

  const header = { typ: 'JWT', alg: 'ES256' };
  const payload = {
    aud: audience,
    exp: expiration,
    sub: 'mailto:notifications@leantrack.app',
  };

  const encoder = new TextEncoder();
  const headerB64 = base64urlEncode(encoder.encode(JSON.stringify(header)));
  const payloadB64 = base64urlEncode(encoder.encode(JSON.stringify(payload)));
  const unsignedToken = `${headerB64}.${payloadB64}`;

  // Import the VAPID private key for signing
  const privateKeyBytes = base64urlDecode(vapidPrivateKey);
  const cryptoKey = await crypto.subtle.importKey(
    'pkcs8',
    convertRawPrivateKeyToPkcs8(privateKeyBytes),
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    cryptoKey,
    encoder.encode(unsignedToken)
  );

  // Convert DER signature to raw r||s format
  const sigBytes = new Uint8Array(signature);
  const rawSig = derToRaw(sigBytes);
  const signatureB64 = base64urlEncode(rawSig);

  return `${unsignedToken}.${signatureB64}`;
}

// Convert raw 32-byte private key to PKCS8 format for Web Crypto API
function convertRawPrivateKeyToPkcs8(rawKey: Uint8Array): ArrayBuffer {
  // PKCS8 wrapper for EC P-256 private key
  const pkcs8Header = new Uint8Array([
    0x30, 0x81, 0x87, 0x02, 0x01, 0x00, 0x30, 0x13,
    0x06, 0x07, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x02,
    0x01, 0x06, 0x08, 0x2a, 0x86, 0x48, 0xce, 0x3d,
    0x03, 0x01, 0x07, 0x04, 0x6d, 0x30, 0x6b, 0x02,
    0x01, 0x01, 0x04, 0x20,
  ]);
  const pkcs8Footer = new Uint8Array([
    0xa1, 0x44, 0x03, 0x42, 0x00,
  ]);

  // We only need header + raw key for the private key part
  const result = new Uint8Array(pkcs8Header.length + rawKey.length);
  result.set(pkcs8Header);
  result.set(rawKey, pkcs8Header.length);
  return result.buffer;
}

// Convert DER-encoded ECDSA signature to raw r||s (64 bytes)
function derToRaw(der: Uint8Array): Uint8Array {
  // If it's already 64 bytes, it might be raw format
  if (der.length === 64) return der;

  const raw = new Uint8Array(64);

  // DER format: 0x30 <len> 0x02 <rLen> <r> 0x02 <sLen> <s>
  if (der[0] === 0x30) {
    let offset = 2;
    // r
    const rLen = der[offset + 1];
    offset += 2;
    const rStart = rLen > 32 ? offset + (rLen - 32) : offset;
    const rDest = rLen > 32 ? 0 : 32 - rLen;
    raw.set(der.slice(rStart, offset + rLen), rDest);
    offset += rLen;
    // s
    const sLen = der[offset + 1];
    offset += 2;
    const sStart = sLen > 32 ? offset + (sLen - 32) : offset;
    const sDest = sLen > 32 ? 0 : 32 - sLen;
    raw.set(der.slice(sStart, offset + sLen), 32 + sDest);
  } else {
    // Assume raw
    raw.set(der.slice(0, 64));
  }

  return raw;
}

// Encrypt push payload using Web Push encryption (aes128gcm)
async function encryptPayload(
  payload: string,
  p256dhKey: string,
  authSecret: string
): Promise<{ encrypted: ArrayBuffer; salt: Uint8Array; localPublicKey: Uint8Array }> {
  const encoder = new TextEncoder();

  // Generate local ECDH key pair
  const localKeyPair = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits']
  );

  // Import subscriber's public key
  const subscriberPubKeyBytes = base64urlDecode(p256dhKey);
  const subscriberPubKey = await crypto.subtle.importKey(
    'raw',
    subscriberPubKeyBytes,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );

  // Derive shared secret
  const sharedSecret = await crypto.subtle.deriveBits(
    { name: 'ECDH', public: subscriberPubKey },
    localKeyPair.privateKey,
    256
  );

  // Export local public key
  const localPublicKeyRaw = await crypto.subtle.exportKey('raw', localKeyPair.publicKey);
  const localPublicKey = new Uint8Array(localPublicKeyRaw);

  // Auth secret
  const authSecretBytes = base64urlDecode(authSecret);

  // Generate salt
  const salt = crypto.getRandomValues(new Uint8Array(16));

  // HKDF to derive PRK using auth secret
  const sharedSecretKey = await crypto.subtle.importKey(
    'raw', sharedSecret, { name: 'HKDF' }, false, ['deriveBits']
  );

  // IKM = HKDF(auth, sharedSecret, "WebPush: info\0" || subscriberPubKey || localPubKey)
  const authInfo = createInfo('WebPush: info', subscriberPubKeyBytes, localPublicKey);
  const ikm = await hkdf(authSecretBytes, new Uint8Array(sharedSecret), authInfo, 32);

  // PRK for content encryption
  const contentEncryptionKeyInfo = encoder.encode('Content-Encoding: aes128gcm\0');
  const cek = await hkdf(salt, ikm, contentEncryptionKeyInfo, 16);

  // Nonce
  const nonceInfo = encoder.encode('Content-Encoding: nonce\0');
  const nonce = await hkdf(salt, ikm, nonceInfo, 12);

  // Encrypt with AES-128-GCM
  const aesKey = await crypto.subtle.importKey(
    'raw', cek, { name: 'AES-GCM' }, false, ['encrypt']
  );

  // Add padding delimiter (0x02 for final record)
  const paddedPayload = new Uint8Array(encoder.encode(payload).length + 1);
  paddedPayload.set(encoder.encode(payload));
  paddedPayload[paddedPayload.length - 1] = 2; // Final record delimiter

  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce, tagLength: 128 },
    aesKey,
    paddedPayload
  );

  return { encrypted, salt, localPublicKey };
}

function createInfo(type: string, subscriberPubKey: Uint8Array, localPubKey: Uint8Array): Uint8Array {
  const encoder = new TextEncoder();
  const typeBytes = encoder.encode(type);
  const result = new Uint8Array(typeBytes.length + 1 + subscriberPubKey.length + localPubKey.length);
  let offset = 0;
  result.set(typeBytes, offset); offset += typeBytes.length;
  result[offset] = 0; offset += 1;
  result.set(subscriberPubKey, offset); offset += subscriberPubKey.length;
  result.set(localPubKey, offset);
  return result;
}

async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, length: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', ikm, { name: 'HKDF' }, false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt, info },
    key,
    length * 8
  );
  return new Uint8Array(bits);
}

// Build the aes128gcm encrypted body with header
function buildAes128gcmBody(encrypted: ArrayBuffer, salt: Uint8Array, localPublicKey: Uint8Array): Uint8Array {
  const recordSize = new Uint8Array(4);
  new DataView(recordSize.buffer).setUint32(0, new Uint8Array(encrypted).length + 86, false); // approximate

  // Header: salt (16) + rs (4) + keyIdLen (1) + keyId (65)
  const header = new Uint8Array(86);
  header.set(salt, 0); // 16 bytes salt
  new DataView(header.buffer).setUint32(16, 4096, false); // record size
  header[20] = 65; // key ID length (uncompressed point)
  header.set(localPublicKey, 21); // 65 bytes public key

  const body = new Uint8Array(header.length + new Uint8Array(encrypted).length);
  body.set(header);
  body.set(new Uint8Array(encrypted), header.length);

  return body;
}

function base64urlEncode(data: Uint8Array): string {
  let binary = '';
  for (const byte of data) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64urlDecode(str: string): Uint8Array {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  const binary = atob(str);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY');
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!vapidPublicKey || !vapidPrivateKey) {
      throw new Error('VAPID keys not configured');
    }
    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Supabase configuration missing');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const { title, body, icon, tag, subscriptionId }: PushRequest = await req.json();

    console.log(`Sending push notification: ${title} - ${body}`);

    let query = supabase.from('push_subscriptions').select('*');
    if (subscriptionId) {
      query = query.eq('id', subscriptionId);
    }

    const { data: subscriptions, error: fetchError } = await query;

    if (fetchError) {
      throw new Error('Failed to fetch subscriptions: ' + fetchError.message);
    }

    if (!subscriptions || subscriptions.length === 0) {
      return new Response(
        JSON.stringify({ success: true, sent: 0, message: 'No subscriptions found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Found ${subscriptions.length} subscriptions`);

    const notificationPayload = JSON.stringify({
      title,
      body,
      icon: icon || '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: tag || 'leantrack-notification',
      vibrate: [200, 100, 200],
      requireInteraction: true,
      data: { url: '/' },
    });

    let sent = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const sub of subscriptions) {
      try {
        // Encrypt payload
        const { encrypted, salt, localPublicKey } = await encryptPayload(
          notificationPayload,
          sub.p256dh,
          sub.auth
        );

        const pushBody = buildAes128gcmBody(encrypted, salt, localPublicKey);

        // Generate VAPID Authorization header
        const jwt = await generateVapidJwt(sub.endpoint, vapidPrivateKey, vapidPublicKey);

        const response = await fetch(sub.endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/octet-stream',
            'Content-Encoding': 'aes128gcm',
            'TTL': '86400',
            'Authorization': `vapid t=${jwt}, k=${vapidPublicKey}`,
            'Urgency': 'high',
          },
          body: pushBody,
        });

        if (response.status === 201 || response.status === 200) {
          sent++;
          console.log(`Push sent to ${sub.endpoint.substring(0, 50)}...`);
        } else if (response.status === 410 || response.status === 404) {
          // Subscription expired, remove it
          console.log(`Subscription expired, removing: ${sub.id}`);
          await supabase.from('push_subscriptions').delete().eq('id', sub.id);
          await supabase.from('notification_settings').delete().eq('subscription_id', sub.id);
          failed++;
        } else {
          const errText = await response.text();
          console.error(`Push failed (${response.status}): ${errText}`);
          errors.push(`${response.status}: ${errText}`);
          failed++;
        }
      } catch (e: any) {
        console.error(`Error sending to subscription ${sub.id}:`, e.message);
        errors.push(e.message);
        failed++;
      }
    }

    return new Response(
      JSON.stringify({ success: true, sent, failed, errors: errors.slice(0, 5) }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Error in send-push-notification:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
