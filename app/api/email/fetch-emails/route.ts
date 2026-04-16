import { NextResponse } from "next/server"
import { searchTicketmasterEmails, searchAXSEmails, getEmailDetails, parseTicketmasterEmail, parseAXSEmail, getEmailMetadata } from "@/lib/gmail"
import { addPendingTicket, checkEmailAlreadyProcessed } from "@/lib/pending-tickets"

export async function POST() {
  console.log("[v0] fetch-emails POST called")
  try {
    // Check if Gmail credentials are configured
    console.log("[v0] Checking credentials...")
    console.log("[v0] GOOGLE_CLIENT_ID exists:", !!process.env.GOOGLE_CLIENT_ID)
    console.log("[v0] GOOGLE_CLIENT_SECRET exists:", !!process.env.GOOGLE_CLIENT_SECRET)
    console.log("[v0] GOOGLE_REFRESH_TOKEN exists:", !!process.env.GOOGLE_REFRESH_TOKEN)
    
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET || !process.env.GOOGLE_REFRESH_TOKEN) {
      console.log("[v0] Missing credentials")
      return NextResponse.json(
        { error: "Gmail API not configured. Please set up Google OAuth credentials." },
        { status: 500 }
      )
    }

    // Search for Ticketmaster emails
    console.log("[v0] Searching for Ticketmaster emails...")
    const ticketmasterMessages = await searchTicketmasterEmails(20)
    console.log("[v0] Found Ticketmaster messages:", ticketmasterMessages?.length || 0)
    
    // Search for AXS emails
    console.log("[v0] Searching for AXS emails...")
    const axsMessages = await searchAXSEmails(20)
    console.log("[v0] Found AXS messages:", axsMessages?.length || 0)
    
    const allMessages = [
      ...(ticketmasterMessages || []).map(m => ({ ...m, source: "ticketmaster" as const })),
      ...(axsMessages || []).map(m => ({ ...m, source: "axs" as const })),
    ]
    
    if (allMessages.length === 0) {
      return NextResponse.json({ 
        success: true, 
        message: "No new ticket emails found",
        processed: 0 
      })
    }

    let processed = 0
    let skipped = 0
    const errors: string[] = []

    for (const message of allMessages) {
      try {
        // Check if this email was already processed
        const alreadyProcessed = await checkEmailAlreadyProcessed(message.id)
        if (alreadyProcessed) {
          skipped++
          continue
        }

        // Get full email details
        const email = await getEmailDetails(message.id)
        const metadata = getEmailMetadata(email)
        
        // Parse ticket details based on source
        let ticketDataArray = null
        if (message.source === "ticketmaster") {
          ticketDataArray = parseTicketmasterEmail(email)
        } else if (message.source === "axs") {
          ticketDataArray = parseAXSEmail(email)
        }

        if (ticketDataArray && ticketDataArray.length > 0) {
          // Add each ticket group as a separate pending ticket
          for (let i = 0; i < ticketDataArray.length; i++) {
            const ticketData = ticketDataArray[i]
            await addPendingTicket({
              ...ticketData,
              ...metadata,
              // Add index to emailId to make each ticket unique
              emailId: ticketDataArray.length > 1 ? `${metadata.emailId}_${i + 1}` : metadata.emailId,
              purchaseDate: metadata.emailDate.split("T")[0],
              status: "pending",
            })
            processed++
          }
        } else {
          errors.push(`Could not parse ${message.source} email: ${metadata.emailSubject}`)
        }
      } catch (error) {
        errors.push(`Error processing message ${message.id}: ${error}`)
      }
    }

    return NextResponse.json({
      success: true,
      message: `Processed ${processed} emails, skipped ${skipped} already imported`,
      processed,
      skipped,
      errors: errors.length > 0 ? errors : undefined,
    })
  } catch (error: any) {
    console.error("[v0] Error fetching emails:", error)
    console.error("[v0] Error message:", error?.message)
    console.error("[v0] Error stack:", error?.stack)
    return NextResponse.json(
      { 
        error: `Failed to fetch emails: ${error?.message || error}`,
        details: error?.response?.data || error?.stack || String(error)
      },
      { status: 500 }
    )
  }
}

export async function GET() {
  // Allow GET for manual triggering
  return POST()
}
