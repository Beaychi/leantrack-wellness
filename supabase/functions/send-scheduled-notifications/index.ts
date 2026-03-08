import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Notification messages for each type
const NOTIFICATION_MESSAGES: Record<string, { title: string; body: string }> = {
  wakeup: {
    title: "Good Morning! ☀️",
    body: "Time to wake up and start your day right! Remember to hydrate.",
  },
  breakfast: {
    title: "Breakfast Time! 🍳",
    body: "Time for your healthy breakfast. Check your meal plan in LeanTrack!",
  },
  lunch: {
    title: "Lunch Time! 🥗",
    body: "Time to refuel with your healthy lunch. Stay on track!",
  },
  dinner: {
    title: "Dinner Time! 🍽️",
    body: "Your evening meal is ready. Keep up the great work!",
  },
  bedtime: {
    title: "Bedtime Reminder 🌙",
    body: "Time to wind down for a good night's rest. Sleep is essential for your health!",
  },
  movement: {
    title: "Move Your Body! 🏃",
    body: "Time for a 2-minute movement break. Stand up, stretch, or walk around!",
  },
};

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Supabase configuration missing');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get current time in HH:MM format
    const now = new Date();
    const currentHour = now.getUTCHours();
    const currentMinute = now.getUTCMinutes();

    console.log(`Checking scheduled notifications at ${currentHour}:${currentMinute} UTC`);

    // Fetch all notification settings with their subscriptions
    const { data: settings, error } = await supabase
      .from('notification_settings')
      .select('*, push_subscriptions!inner(id, endpoint, p256dh, auth)')
      .eq('notifications_enabled', true);

    if (error) {
      throw new Error('Failed to fetch notification settings: ' + error.message);
    }

    if (!settings || settings.length === 0) {
      return new Response(
        JSON.stringify({ success: true, checked: 0, sent: 0, message: 'No active notification settings' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Found ${settings.length} notification settings to check`);

    let totalSent = 0;

    for (const setting of settings) {
      // Check each scheduled time against current time (within 1 minute window)
      const timesToCheck = [
        { time: setting.wakeup_time, type: 'wakeup' },
        { time: setting.breakfast_time, type: 'breakfast' },
        { time: setting.lunch_time, type: 'lunch' },
        { time: setting.dinner_time, type: 'dinner' },
        { time: setting.bedtime, type: 'bedtime' },
      ];

      for (const { time, type } of timesToCheck) {
        if (!time) continue;

        const [schedHour, schedMinute] = time.split(':').map(Number);

        // Check if current time matches (within 1 minute)
        if (schedHour === currentHour && Math.abs(schedMinute - currentMinute) <= 1) {
          const message = NOTIFICATION_MESSAGES[type];
          if (message) {
            try {
              // Send push via the send-push-notification function
              const pushResponse = await fetch(`${supabaseUrl}/functions/v1/send-push-notification`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${supabaseServiceKey}`,
                },
                body: JSON.stringify({
                  title: message.title,
                  body: message.body,
                  tag: `leantrack-${type}`,
                  subscriptionId: setting.push_subscriptions.id,
                }),
              });

              if (pushResponse.ok) {
                totalSent++;
                console.log(`Sent ${type} notification to subscription ${setting.subscription_id}`);
              } else {
                const errText = await pushResponse.text();
                console.error(`Failed to send ${type} notification: ${errText}`);
              }
            } catch (e: any) {
              console.error(`Error sending ${type} notification:`, e.message);
            }
          }
        }
      }

      // Movement reminders (during work hours 9-18 UTC)
      if (setting.movement_enabled && currentHour >= 9 && currentHour < 18) {
        const interval = setting.movement_interval || 45;
        // Send if current minute is a multiple of the interval
        if (currentMinute % interval === 0) {
          const message = NOTIFICATION_MESSAGES.movement;
          try {
            const pushResponse = await fetch(`${supabaseUrl}/functions/v1/send-push-notification`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${supabaseServiceKey}`,
              },
              body: JSON.stringify({
                title: message.title,
                body: message.body,
                tag: 'leantrack-movement',
                subscriptionId: setting.push_subscriptions.id,
              }),
            });

            if (pushResponse.ok) {
              totalSent++;
              console.log(`Sent movement reminder to subscription ${setting.subscription_id}`);
            }
          } catch (e: any) {
            console.error('Error sending movement notification:', e.message);
          }
        }
      }
    }

    return new Response(
      JSON.stringify({ success: true, checked: settings.length, sent: totalSent }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Error in send-scheduled-notifications:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
