import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import ExcelJS from "npm:exceljs@4.4.0";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface WeightEntry {
  date: string;
  weight: number;
  unit?: string;
}

interface MealEntry {
  date: string;
  mealsCompleted: number;
}

interface ExerciseEntry {
  date: string;
  name: string;
  duration: number;
}

interface WaterEntry {
  date: string;
  glasses: number;
}

interface EmailReportRequest {
  email: string;
  reportType: "weekly" | "monthly";
  subscriptionId?: string;
  reportData: {
    weight: WeightEntry[];
    meals: MealEntry[];
    exercises: ExerciseEntry[];
    water: WaterEntry[];
  };
}

const generateExcelReport = async (reportData: EmailReportRequest["reportData"], reportType: string): Promise<Uint8Array> => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "LeanTrack";
  workbook.created = new Date();

  // Safely access data with defaults
  const weightData = reportData?.weight || [];
  const mealsData = reportData?.meals || [];
  const exercisesData = reportData?.exercises || [];
  const waterData = reportData?.water || [];

  // ===== Summary Sheet =====
  const summarySheet = workbook.addWorksheet("Summary", {
    properties: { tabColor: { argb: "4CAF50" } },
  });

  // Title styling
  summarySheet.mergeCells("A1:D1");
  const titleCell = summarySheet.getCell("A1");
  titleCell.value = `🏃 LeanTrack ${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report`;
  titleCell.font = { size: 20, bold: true, color: { argb: "FFFFFF" } };
  titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "4CAF50" } };
  titleCell.alignment = { horizontal: "center", vertical: "middle" };
  summarySheet.getRow(1).height = 40;

  // Date range
  summarySheet.mergeCells("A2:D2");
  const dateCell = summarySheet.getCell("A2");
  dateCell.value = `Generated: ${new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}`;
  dateCell.font = { italic: true, color: { argb: "666666" } };
  dateCell.alignment = { horizontal: "center" };

  // Summary stats
  const latestWeight = weightData.length > 0 ? weightData[weightData.length - 1].weight : 0;
  const startWeight = weightData.length > 0 ? weightData[0].weight : 0;
  const weightChange = latestWeight - startWeight;
  const totalMeals = mealsData.reduce((sum, m) => sum + (m.mealsCompleted || 0), 0);
  const totalExercises = exercisesData.length;
  const totalExerciseMinutes = exercisesData.reduce((sum, e) => sum + (e.duration || 0), 0);
  const avgWater = waterData.length > 0 
    ? (waterData.reduce((sum, w) => sum + (w.glasses || 0), 0) / waterData.length)
    : 0;

  // Summary table
  summarySheet.addRow([]);
  const statsHeaders = ["Metric", "Value", "Notes"];
  const headerRow = summarySheet.addRow(statsHeaders);
  headerRow.font = { bold: true, color: { argb: "FFFFFF" } };
  headerRow.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "2E7D32" } };
    cell.alignment = { horizontal: "center" };
  });

  const statsData = [
    ["Current Weight", `${latestWeight} kg`, weightData.length > 0 ? "Latest recorded" : "No data"],
    ["Weight Change", `${weightChange >= 0 ? "+" : ""}${weightChange.toFixed(1)} kg`, weightChange <= 0 ? "Great progress! 🎉" : "Keep going!"],
    ["Meals Logged", totalMeals.toString(), `${mealsData.length} days tracked`],
    ["Exercises Completed", totalExercises.toString(), `${totalExerciseMinutes} total minutes`],
    ["Avg Water/Day", `${avgWater.toFixed(1)} glasses`, waterData.length > 0 ? `${waterData.length} days tracked` : "No data"],
  ];

  statsData.forEach((row, idx) => {
    const dataRow = summarySheet.addRow(row);
    dataRow.eachCell((cell, colNumber) => {
      cell.fill = { 
        type: "pattern", 
        pattern: "solid", 
        fgColor: { argb: idx % 2 === 0 ? "F5F5F5" : "FFFFFF" } 
      };
      cell.border = {
        top: { style: "thin", color: { argb: "DDDDDD" } },
        bottom: { style: "thin", color: { argb: "DDDDDD" } },
      };
    });
  });

  // Set column widths
  summarySheet.getColumn(1).width = 25;
  summarySheet.getColumn(2).width = 20;
  summarySheet.getColumn(3).width = 30;

  // ===== Weight Sheet =====
  const weightSheet = workbook.addWorksheet("Weight Tracking", {
    properties: { tabColor: { argb: "2196F3" } },
  });

  weightSheet.mergeCells("A1:C1");
  const weightTitle = weightSheet.getCell("A1");
  weightTitle.value = "⚖️ Weight Tracking History";
  weightTitle.font = { size: 16, bold: true, color: { argb: "FFFFFF" } };
  weightTitle.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "2196F3" } };
  weightTitle.alignment = { horizontal: "center" };
  weightSheet.getRow(1).height = 30;

  weightSheet.addRow([]);
  const weightHeaders = weightSheet.addRow(["Date", "Weight", "Unit"]);
  weightHeaders.font = { bold: true };
  weightHeaders.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "BBDEFB" } };
  });

  weightData.forEach((w) => {
    weightSheet.addRow([w.date, w.weight, w.unit || "kg"]);
  });

  if (weightData.length === 0) {
    weightSheet.addRow(["No weight data recorded yet", "", ""]);
  }

  weightSheet.getColumn(1).width = 20;
  weightSheet.getColumn(2).width = 15;
  weightSheet.getColumn(3).width = 10;

  // ===== Meals Sheet =====
  const mealsSheet = workbook.addWorksheet("Meals", {
    properties: { tabColor: { argb: "FF9800" } },
  });

  mealsSheet.mergeCells("A1:B1");
  const mealsTitle = mealsSheet.getCell("A1");
  mealsTitle.value = "🍽️ Meals Completed";
  mealsTitle.font = { size: 16, bold: true, color: { argb: "FFFFFF" } };
  mealsTitle.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF9800" } };
  mealsTitle.alignment = { horizontal: "center" };
  mealsSheet.getRow(1).height = 30;

  mealsSheet.addRow([]);
  const mealsHeaders = mealsSheet.addRow(["Date", "Meals Completed"]);
  mealsHeaders.font = { bold: true };
  mealsHeaders.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE0B2" } };
  });

  mealsData.forEach((m) => {
    mealsSheet.addRow([m.date, m.mealsCompleted]);
  });

  if (mealsData.length === 0) {
    mealsSheet.addRow(["No meals logged yet", ""]);
  }

  mealsSheet.getColumn(1).width = 20;
  mealsSheet.getColumn(2).width = 20;

  // ===== Exercises Sheet =====
  const exercisesSheet = workbook.addWorksheet("Exercises", {
    properties: { tabColor: { argb: "9C27B0" } },
  });

  exercisesSheet.mergeCells("A1:C1");
  const exercisesTitle = exercisesSheet.getCell("A1");
  exercisesTitle.value = "💪 Exercise Log";
  exercisesTitle.font = { size: 16, bold: true, color: { argb: "FFFFFF" } };
  exercisesTitle.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "9C27B0" } };
  exercisesTitle.alignment = { horizontal: "center" };
  exercisesSheet.getRow(1).height = 30;

  exercisesSheet.addRow([]);
  const exercisesHeaders = exercisesSheet.addRow(["Date", "Exercise", "Duration (min)"]);
  exercisesHeaders.font = { bold: true };
  exercisesHeaders.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "E1BEE7" } };
  });

  exercisesData.forEach((e) => {
    exercisesSheet.addRow([e.date, e.name, e.duration]);
  });

  if (exercisesData.length === 0) {
    exercisesSheet.addRow(["No exercises logged yet", "", ""]);
  }

  exercisesSheet.getColumn(1).width = 20;
  exercisesSheet.getColumn(2).width = 30;
  exercisesSheet.getColumn(3).width = 18;

  // ===== Water Sheet =====
  const waterSheet = workbook.addWorksheet("Water Intake", {
    properties: { tabColor: { argb: "03A9F4" } },
  });

  waterSheet.mergeCells("A1:B1");
  const waterTitle = waterSheet.getCell("A1");
  waterTitle.value = "💧 Water Intake";
  waterTitle.font = { size: 16, bold: true, color: { argb: "FFFFFF" } };
  waterTitle.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "03A9F4" } };
  waterTitle.alignment = { horizontal: "center" };
  waterSheet.getRow(1).height = 30;

  waterSheet.addRow([]);
  const waterHeaders = waterSheet.addRow(["Date", "Glasses"]);
  waterHeaders.font = { bold: true };
  waterHeaders.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "B3E5FC" } };
  });

  waterData.forEach((w) => {
    waterSheet.addRow([w.date, w.glasses]);
  });

  if (waterData.length === 0) {
    waterSheet.addRow(["No water intake logged yet", ""]);
  }

  waterSheet.getColumn(1).width = 20;
  waterSheet.getColumn(2).width = 15;

  // Generate buffer
  const buffer = await workbook.xlsx.writeBuffer();
  return new Uint8Array(buffer);
};

const generateReportHtml = (reportData: EmailReportRequest["reportData"], reportType: string, email: string, subscriptionId?: string) => {
  const weightData = reportData?.weight || [];
  const mealsData = reportData?.meals || [];
  const exercisesData = reportData?.exercises || [];
  const waterData = reportData?.water || [];

  const latestWeight = weightData.length > 0 ? weightData[weightData.length - 1].weight : null;
  const startWeight = weightData.length > 0 ? weightData[0].weight : null;
  const weightChange = latestWeight !== null && startWeight !== null 
    ? (latestWeight - startWeight).toFixed(1) 
    : "0";

  const totalMeals = mealsData.reduce((sum, m) => sum + (m.mealsCompleted || 0), 0);
  const totalExercises = exercisesData.length;
  const totalExerciseMinutes = exercisesData.reduce((sum, e) => sum + (e.duration || 0), 0);
  const avgWater = waterData.length > 0 
    ? (waterData.reduce((sum, w) => sum + (w.glasses || 0), 0) / waterData.length).toFixed(1)
    : "0";

  // Create unsubscribe link
  const unsubscribeUrl = `${SUPABASE_URL}/functions/v1/unsubscribe-email?email=${encodeURIComponent(email)}${subscriptionId ? `&id=${subscriptionId}` : ""}`;

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background: #f5f5f5; }
        .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
        .header { background: linear-gradient(135deg, #4CAF50, #2E7D32); color: white; padding: 30px; text-align: center; }
        .header h1 { margin: 0; font-size: 28px; }
        .content { padding: 30px; }
        .stat-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin: 20px 0; }
        .stat-box { background: #f8f9fa; border-radius: 12px; padding: 20px; text-align: center; border: 1px solid #e9ecef; }
        .stat-value { font-size: 32px; font-weight: bold; color: #4CAF50; }
        .stat-label { color: #666; font-size: 14px; margin-top: 4px; }
        .stat-detail { color: #888; font-size: 12px; margin-top: 2px; }
        .section { margin: 20px 0; padding: 15px; background: #fafafa; border-radius: 8px; }
        .section h3 { margin: 0 0 10px 0; color: #333; font-size: 16px; }
        .section-content { color: #666; font-size: 14px; }
        .footer { text-align: center; padding: 20px; color: #999; font-size: 12px; border-top: 1px solid #eee; }
        .positive { color: #4CAF50; }
        .negative { color: #f44336; }
        .attachment-note { background: #e8f5e9; border-radius: 8px; padding: 15px; margin: 20px 0; text-align: center; }
        .attachment-note p { margin: 0; color: #2E7D32; font-size: 14px; }
        .unsubscribe-link { color: #999; text-decoration: underline; }
        .unsubscribe-link:hover { color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🏃 LeanTrack ${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report</h1>
          <p style="margin: 10px 0 0 0; opacity: 0.9;">Your progress summary</p>
        </div>
        <div class="content">
          <div class="attachment-note">
            <p>📎 <strong>Your detailed Excel report is attached!</strong><br>
            <span style="font-size: 12px;">Open it to see your complete progress with all data organized in sheets.</span></p>
          </div>
          
          <div class="stat-grid">
            <div class="stat-box">
              <div class="stat-value">${latestWeight !== null ? latestWeight : "N/A"}<span style="font-size: 16px">${latestWeight !== null ? "kg" : ""}</span></div>
              <div class="stat-label">Current Weight</div>
              <div class="stat-detail">${weightData.length} entries recorded</div>
            </div>
            <div class="stat-box">
              <div class="stat-value ${parseFloat(weightChange) <= 0 ? 'positive' : 'negative'}">${parseFloat(weightChange) > 0 ? '+' : ''}${weightChange}<span style="font-size: 16px">kg</span></div>
              <div class="stat-label">Weight Change</div>
              <div class="stat-detail">${parseFloat(weightChange) <= 0 ? '🎉 Great job!' : 'Keep going!'}</div>
            </div>
            <div class="stat-box">
              <div class="stat-value">${totalMeals}</div>
              <div class="stat-label">Meals Logged</div>
              <div class="stat-detail">${mealsData.length} days tracked</div>
            </div>
            <div class="stat-box">
              <div class="stat-value">${totalExercises}</div>
              <div class="stat-label">Exercises Done</div>
              <div class="stat-detail">${totalExerciseMinutes} total minutes</div>
            </div>
            <div class="stat-box" style="grid-column: span 2;">
              <div class="stat-value">${avgWater}</div>
              <div class="stat-label">Avg. Water Glasses/Day</div>
              <div class="stat-detail">${waterData.length} days tracked</div>
            </div>
          </div>

          ${weightData.length > 0 ? `
          <div class="section">
            <h3>📈 Weight Trend (Last 5 Entries)</h3>
            <div class="section-content">
              ${weightData.slice(-5).map(w => `${w.date}: <strong>${w.weight}kg</strong>`).join(" → ")}
            </div>
          </div>
          ` : ""}

          ${exercisesData.length > 0 ? `
          <div class="section">
            <h3>💪 Recent Exercises</h3>
            <div class="section-content">
              ${exercisesData.slice(-5).map(e => `${e.name} (${e.duration}min)`).join(", ")}
            </div>
          </div>
          ` : ""}

          <p style="color: #666; text-align: center; margin-top: 20px;">Keep up the great work! Every small step counts towards your health goals. 💪</p>
        </div>
        <div class="footer">
          <p>LeanTrack • Your Personal Health Companion</p>
          <p>You're receiving this because you subscribed to ${reportType} reports.</p>
          <p style="margin-top: 10px;">
            <a href="${unsubscribeUrl}" class="unsubscribe-link">Unsubscribe from email reports</a>
          </p>
        </div>
      </div>
    </body>
    </html>
  `;
};

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, reportType, reportData, subscriptionId }: EmailReportRequest = await req.json();

    console.log(`Sending ${reportType} report to ${email}`);
    console.log("Report data received:", JSON.stringify(reportData, null, 2));

    // Generate Excel file
    const excelBuffer = await generateExcelReport(reportData, reportType);
    const excelBase64 = btoa(String.fromCharCode(...excelBuffer));

    // Generate HTML email
    const html = generateReportHtml(reportData, reportType, email, subscriptionId);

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
        attachments: [
          {
            filename: `LeanTrack-${reportType}-report-${new Date().toISOString().split("T")[0]}.xlsx`,
            content: excelBase64,
          },
        ],
      }),
    });

    const emailResponse = await res.json();

    if (!res.ok) {
      console.error("Resend API error:", emailResponse);
      throw new Error(emailResponse.message || "Failed to send email");
    }

    console.log("Email sent successfully with Excel attachment:", emailResponse);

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
