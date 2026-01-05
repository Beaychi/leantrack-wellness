import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};


interface EmailReportRequest {
  email: string;
  reportType: "weekly" | "monthly";
  reportData: {
    weightLogs: { date: string; weight: number }[];
    completedMeals: { date: string; meals: string[] }[];
    exerciseLogs: { date: string; exercises: string[] }[];
    waterLogs: { date: string; glasses: number }[];
  };
}

const generateReportHtml = (reportData: EmailReportRequest["reportData"], reportType: string) => {
  // Handle undefined or empty arrays with safe defaults
  const weightLogs = reportData?.weightLogs || [];
  const completedMeals = reportData?.completedMeals || [];
  const exerciseLogs = reportData?.exerciseLogs || [];
  const waterLogs = reportData?.waterLogs || [];

  const weightEntries = weightLogs.slice(-7);
  const latestWeight = weightEntries[weightEntries.length - 1]?.weight || "N/A";
  const startWeight = weightEntries[0]?.weight || latestWeight;
  const weightChange = typeof latestWeight === "number" && typeof startWeight === "number" 
    ? (latestWeight - startWeight).toFixed(1) 
    : "0";

  const totalMeals = completedMeals.reduce((sum, day) => sum + (day.meals?.length || 0), 0);
  const totalExercises = exerciseLogs.reduce((sum, day) => sum + (day.exercises?.length || 0), 0);
  const avgWater = waterLogs.length > 0 
    ? (waterLogs.reduce((sum, day) => sum + (day.glasses || 0), 0) / waterLogs.length).toFixed(1)
    : "0";

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background: #f5f5f5; }
        .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
        .header { background: linear-gradient(135deg, #4CAF50, #2E7D32); color: white; padding: 30px; text-align: center; }
        .header h1 { margin: 0; font-size: 28px; }
        .content { padding: 30px; }
        .stat-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin: 20px 0; }
        .stat-box { background: #f8f9fa; border-radius: 12px; padding: 20px; text-align: center; }
        .stat-value { font-size: 32px; font-weight: bold; color: #4CAF50; }
        .stat-label { color: #666; font-size: 14px; margin-top: 4px; }
        .footer { text-align: center; padding: 20px; color: #999; font-size: 12px; border-top: 1px solid #eee; }
        .positive { color: #4CAF50; }
        .negative { color: #f44336; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🏃 LeanTrack ${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report</h1>
          <p style="margin: 10px 0 0 0; opacity: 0.9;">Your progress summary</p>
        </div>
        <div class="content">
          <div class="stat-grid">
            <div class="stat-box">
              <div class="stat-value">${latestWeight}<span style="font-size: 16px">kg</span></div>
              <div class="stat-label">Current Weight</div>
            </div>
            <div class="stat-box">
              <div class="stat-value ${parseFloat(weightChange) <= 0 ? 'positive' : 'negative'}">${parseFloat(weightChange) > 0 ? '+' : ''}${weightChange}<span style="font-size: 16px">kg</span></div>
              <div class="stat-label">Weight Change</div>
            </div>
            <div class="stat-box">
              <div class="stat-value">${totalMeals}</div>
              <div class="stat-label">Meals Logged</div>
            </div>
            <div class="stat-box">
              <div class="stat-value">${totalExercises}</div>
              <div class="stat-label">Exercises Done</div>
            </div>
            <div class="stat-box" style="grid-column: span 2;">
              <div class="stat-value">${avgWater}</div>
              <div class="stat-label">Avg. Water Glasses/Day</div>
            </div>
          </div>
          <p style="color: #666; text-align: center; margin-top: 20px;">Keep up the great work! Every small step counts towards your health goals.</p>
        </div>
        <div class="footer">
          <p>LeanTrack • Your Personal Health Companion</p>
          <p>You're receiving this because you subscribed to ${reportType} reports.</p>
        </div>
      </div>
    </body>
    </html>
  `;
};

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, reportType, reportData }: EmailReportRequest = await req.json();

    console.log(`Sending ${reportType} report to ${email}`);

    const html = generateReportHtml(reportData, reportType);

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "LeanTrack <onboarding@resend.dev>",
        to: [email],
        subject: `Your LeanTrack ${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Progress Report 📊`,
        html,
      }),
    });

    const emailResponse = await res.json();

    if (!res.ok) {
      console.error("Resend API error:", emailResponse);
      throw new Error(emailResponse.message || "Failed to send email");
    }

    console.log("Email sent successfully:", emailResponse);

    return new Response(JSON.stringify({ success: true, ...emailResponse }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error sending email report:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
