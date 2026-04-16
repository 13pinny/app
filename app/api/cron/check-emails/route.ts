import { NextResponse } from "next/server"
import { searchTicketmasterEmails, getEmailDetails, parseTicketmasterEmail, getEmailMetadata } from "@/lib/gmail"
import { addPendingTicket, checkEmailAlreadyProcessed } from "@/lib/pending-tickets"

// This endpoint is called by Vercel Cron
export async function GET(request: Request) {
  try {
    // Verify the request is from Vercel Cron (in production)
    const authHeader = request.headers.get("authorization")
    if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Check if Gmail credentials are configured
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET || !process.env.GOOGLE_REFRESH_TOKEN) {
      console.log("Gmail API not configured, skipping email check")
      return NextResponse.json({ 
        success: false, 
        message: "Gmail API not configured" 
      })
    }

    // Search for Ticketmaster emails
    const messages = await searchTicketmasterEmails(10)
    
    if (!messages || messages.length === 0) {
      return NextResponse.json({ 
        success: true, 
        message: "No new Ticketmaster emails found",
        processed: 0 
      })
    }

    let processed = 0
    let skipped = 0

    for (const message of messages) {
      try {
        // Check if this email was already processed
        const alreadyProcessed = await checkEmailAlreadyProcessed(message.id)
        if (alreadyProcessed) {
          skipped++
          continue
        }

        // Get full email details
        const email = await getEmailDetails(message.id)
        
        // Parse ticket details from email
        const ticketData = parseTicketmasterEmail(email)
        const metadata = getEmailMetadata(email)

        if (ticketData) {
          // Add to pending tickets
          await addPendingTicket({
            ...ticketData,
            ...metadata,
            purchaseDate: metadata.emailDate.split("T")[0],
            status: "pending",
          })
          processed++
        }
      } catch (error) {
        console.error(`Error processing message ${message.id}:`, error)
      }
    }

    console.log(`Cron job completed: processed ${processed}, skipped ${skipped}`)

    return NextResponse.json({
      success: true,
      processed,
      skipped,
    })
  } catch (error) {
    console.error("Cron job error:", error)
    return NextResponse.json(
      { error: `Cron job failed: ${error}` },
      { status: 500 }
    )
  }
}
