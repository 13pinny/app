import { google } from "googleapis"

const SCOPES = ["https://www.googleapis.com/auth/gmail.readonly"]

// Create OAuth2 client
function getOAuth2Client() {
  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error("Missing Google OAuth credentials in environment variables")
  }

  const oauth2Client = new google.auth.OAuth2(clientId, clientSecret)
  oauth2Client.setCredentials({ refresh_token: refreshToken })

  return oauth2Client
}

// Get Gmail API client
function getGmailClient() {
  const auth = getOAuth2Client()
  return google.gmail({ version: "v1", auth })
}

// Search for Ticketmaster confirmation emails
export async function searchTicketmasterEmails(maxResults = 10): Promise<any[]> {
  console.log("[v0] searchTicketmasterEmails called")
  try {
    const gmail = getGmailClient()
    console.log("[v0] Gmail client created")
    
    // Search query for any email with "ticketmaster" in subject or body, excluding those with "code" - search 1 year back
    const query = 'ticketmaster -code newer_than:365d'
    console.log("[v0] Searching with query:", query)
    
    const response = await gmail.users.messages.list({
      userId: "me",
      q: query,
      maxResults,
    })
    
    console.log("[v0] Gmail API response received, messages:", response.data.messages?.length || 0)
    return response.data.messages || []
  } catch (error) {
    console.error("[v0] Error in searchTicketmasterEmails:", error)
    throw error
  }
}

// Get full email details
export async function getEmailDetails(messageId: string): Promise<any> {
  const gmail = getGmailClient()
  
  const response = await gmail.users.messages.get({
    userId: "me",
    id: messageId,
    format: "full",
  })

  return response.data
}

// Parse email body from parts
function getEmailBody(payload: any): string {
  let body = ""

  if (payload.body?.data) {
    body = Buffer.from(payload.body.data, "base64").toString("utf-8")
  } else if (payload.parts) {
    for (const part of payload.parts) {
      if (part.mimeType === "text/plain" && part.body?.data) {
        body = Buffer.from(part.body.data, "base64").toString("utf-8")
        break
      } else if (part.mimeType === "text/html" && part.body?.data) {
        body = Buffer.from(part.body.data, "base64").toString("utf-8")
      } else if (part.parts) {
        body = getEmailBody(part)
        if (body) break
      }
    }
  }

  return body
}

// Parsed ticket result type
type ParsedTicket = {
  eventName: string
  eventDate: string
  venue: string
  city: string
  section: string
  row: string
  seatNumbers: string
  quantity: number
  costPerTicket: number
  totalCost: number
  confirmationNumber: string
}

// Parse Ticketmaster email to extract ticket details (returns array for multiple seat groups)
export function parseTicketmasterEmail(email: any): ParsedTicket[] | null {
  try {
    const headers = email.payload?.headers || []
    const subject = headers.find((h: any) => h.name === "Subject")?.value || ""
    const body = getEmailBody(email.payload)

    // Remove HTML tags and normalize whitespace for easier parsing
    let textBody = body.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ")
    
    // Remove forwarded message headers that can confuse parsing
    textBody = textBody.replace(/[-]+\s*Forwarded message\s*[-]+.*?Subject:[^Y]*You Got/i, "You Got")
    
    console.log("[v0] Parsing email body snippet:", textBody.substring(0, 800))

    // Check if this is a ticket confirmation email (contains "You Got the Tickets")
    if (!textBody.toLowerCase().includes("you got the tickets")) {
      console.log("[v0] Not a ticket confirmation email, skipping")
      return null
    }

    // Extract confirmation/order number (format: "Order # 9-46030/DL2")
    const orderMatch = textBody.match(/Order\s*#\s*([\d-]+\/[A-Z0-9]+)/i)
    const confirmationNumber = orderMatch ? orderMatch[1] : ""
    console.log("[v0] Confirmation number:", confirmationNumber)

    // Extract event name from subject line first (most reliable)
    // Subject format: "You Got Tickets To Ali Siddiq: The Custom Fit Tour"
    let eventName = ""
    const subjectMatch = subject.match(/You Got (?:the )?Tickets(?: To)?\s+(.+)/i)
    if (subjectMatch) {
      eventName = subjectMatch[1].trim()
    }
    
    // Fallback: look in body after order number, before the day of week
    if (!eventName) {
      const eventMatch = textBody.match(/Order\s*#\s*[\d-]+\/[A-Z0-9]+\s+([A-Za-z][\w\s&':,-]+?)\s+(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s*·/i)
      if (eventMatch) {
        eventName = eventMatch[1].trim()
      }
    }
    
    // Simplify event name to just the artist (remove tour names, etc.)
    // Split on common separators like ":", "-", "presents", "Tour", etc.
    if (eventName) {
      // Remove everything after ":" or " - " or " presents " or " Presents "
      eventName = eventName.split(/\s*[:\-–]\s*/)[0].trim()
      eventName = eventName.split(/\s+presents\s+/i)[0].trim()
      // Also remove "The ... Tour" if it's still there
      eventName = eventName.replace(/\s+The\s+.*Tour$/i, "").trim()
      // Remove trailing "Presents" if it's at the end
      eventName = eventName.replace(/\s+Presents$/i, "").trim()
    }
    console.log("[v0] Event name:", eventName)

    // Extract date and time - format: "Fri · May 23, 2026 · 8:00 PM" or "Mon · Sep 07, 2026 · 7:30 PM"
    let eventDate = ""
    const dateMatch = textBody.match(/(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s*·\s*([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})\s*·\s*(\d{1,2}:\d{2})\s*(AM|PM)/i)
    if (dateMatch) {
      const [, month, day, year, time, ampm] = dateMatch
      const dateStr = `${month} ${day}, ${year} ${time} ${ampm}`
      console.log("[v0] Date string found:", dateStr)
      const parsedDate = new Date(dateStr)
      if (!isNaN(parsedDate.getTime())) {
        eventDate = parsedDate.toISOString()
      }
    }
    console.log("[v0] Event date:", eventDate)

    // Extract venue and city
    let venue = ""
    let city = ""
    
    // Pattern 1: "8:00 PM Prudential Center — Newark, New Jersey Get Directions"
    let venueMatch = textBody.match(/\d{1,2}:\d{2}\s*(?:AM|PM)\s+([A-Za-z0-9][\w\s'.&-]+?)\s*[—–-]\s*([A-Za-z][\w\s,]+?)(?:\s*Get Directions|\s*Sec\s)/i)
    
    // Pattern 2: "VENUE — City, State Get Directions" (no time prefix, for events without specific date/time shown)
    if (!venueMatch) {
      venueMatch = textBody.match(/([A-Za-z0-9][\w\s'.&-]+?)\s*[—–-]\s*([A-Za-z][\w\s,]+?)\s*Get Directions/i)
    }
    
    if (venueMatch) {
      venue = venueMatch[1].trim()
      city = venueMatch[2].trim()
    }
    console.log("[v0] Venue:", venue)
    console.log("[v0] City:", city)

    // Extract ALL seat entries - handles both ranges "Seat 1 - 4" and individual "Seat 112"
    // Use global match to find all occurrences
    const seatGroupRegex = /Sec\s*(\w+),?\s*Row\s*(\w+),?\s*Seat\s*(\d+(?:\s*-\s*\d+)?)/gi
    const rawSeats: { section: string; row: string; seat: string }[] = []
    
    let seatMatch
    while ((seatMatch = seatGroupRegex.exec(textBody)) !== null) {
      const section = seatMatch[1].trim()
      const row = seatMatch[2].trim()
      const seat = seatMatch[3].trim()
      rawSeats.push({ section, row, seat })
      console.log("[v0] Found raw seat - Section:", section, "Row:", row, "Seat:", seat)
    }
    
    // If no seats found, return null
    if (rawSeats.length === 0) {
      console.log("[v0] No seat groups found")
      return null
    }
    
    // Group seats by section+row and consolidate
    const seatGroupMap = new Map<string, { section: string; row: string; seats: number[] }>()
    
    for (const rawSeat of rawSeats) {
      const key = `${rawSeat.section}-${rawSeat.row}`
      if (!seatGroupMap.has(key)) {
        seatGroupMap.set(key, { section: rawSeat.section, row: rawSeat.row, seats: [] })
      }
      
      const group = seatGroupMap.get(key)!
      // Check if it's a range (e.g., "1 - 4") or single seat (e.g., "112")
      const rangeMatch = rawSeat.seat.match(/(\d+)\s*-\s*(\d+)/)
      if (rangeMatch) {
        const start = parseInt(rangeMatch[1])
        const end = parseInt(rangeMatch[2])
        for (let i = start; i <= end; i++) {
          group.seats.push(i)
        }
      } else {
        group.seats.push(parseInt(rawSeat.seat))
      }
    }
    
    // Convert map to array and format seat numbers
    const seatGroups: { section: string; row: string; seatNumbers: string; quantity: number }[] = []
    
    for (const [, group] of seatGroupMap) {
      // Sort seats and create ranges where possible
      const sortedSeats = [...new Set(group.seats)].sort((a, b) => a - b)
      const quantity = sortedSeats.length
      
      // Format as range if consecutive, otherwise list
      let seatNumbers = ""
      if (sortedSeats.length > 1) {
        // Check if all consecutive
        const isConsecutive = sortedSeats.every((seat, i) => 
          i === 0 || seat === sortedSeats[i - 1] + 1 || seat === sortedSeats[i - 1] + 2
        )
        if (isConsecutive || sortedSeats.length <= 4) {
          seatNumbers = `${sortedSeats[0]} - ${sortedSeats[sortedSeats.length - 1]}`
        } else {
          seatNumbers = sortedSeats.join(", ")
        }
      } else {
        seatNumbers = sortedSeats[0].toString()
      }
      
      seatGroups.push({ section: group.section, row: group.row, seatNumbers, quantity })
      console.log("[v0] Consolidated seat group - Section:", group.section, "Row:", group.row, "Seats:", seatNumbers, "Qty:", quantity)
    }

    // Extract total cost - format: "Total: $151.00" or "Total $136.80"
    let totalCost = 0
    const totalMatch = textBody.match(/Total:?\s*\$?([\d,]+\.?\d*)/i)
    if (totalMatch) {
      totalCost = parseFloat(totalMatch[1].replace(",", ""))
    }
    console.log("[v0] Total cost:", totalCost)

    // Calculate total quantity across all seat groups
    const totalQuantity = seatGroups.reduce((sum, group) => sum + group.quantity, 0)
    
    // Create a parsed ticket for each seat group
    const parsedTickets: ParsedTicket[] = seatGroups.map((group) => {
      // Distribute cost proportionally based on quantity
      const groupCost = totalQuantity > 0 ? (totalCost * group.quantity) / totalQuantity : 0
      const costPerTicket = group.quantity > 0 ? groupCost / group.quantity : 0
      
      return {
        eventName,
        eventDate,
        venue,
        city,
        section: group.section,
        row: group.row,
        seatNumbers: group.seatNumbers,
        quantity: group.quantity,
        costPerTicket: Math.round(costPerTicket * 100) / 100,
        totalCost: Math.round(groupCost * 100) / 100,
        confirmationNumber,
      }
    })

    console.log("[v0] Created", parsedTickets.length, "parsed ticket(s) from email")
    return parsedTickets
  } catch (error) {
    console.error("[v0] Error parsing Ticketmaster email:", error)
    return null
  }
}

// Parse AXS email to extract ticket details (returns array for multiple seat groups)
export function parseAXSEmail(email: any): ParsedTicket[] | null {
  try {
    const headers = email.payload?.headers || []
    const subject = headers.find((h: any) => h.name === "Subject")?.value || ""
    const body = getEmailBody(email.payload)

    // Remove HTML tags and normalize whitespace for easier parsing
    let textBody = body.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ")
    
    // Remove forwarded message headers
    textBody = textBody.replace(/[-]+\s*Forwarded message\s*[-]+.*?Subject:[^T]*Thank/i, "Thank")
    
    console.log("[v0] Parsing AXS email body snippet:", textBody.substring(0, 800))

    // Check if this is an AXS order confirmation
    if (!textBody.toLowerCase().includes("axs") || !textBody.toLowerCase().includes("confirmation number")) {
      console.log("[v0] Not an AXS confirmation email, skipping")
      return null
    }

    // Extract confirmation number (format: "confirmation number is 17683942")
    const orderMatch = textBody.match(/confirmation number is\s*(\d+)/i)
    const confirmationNumber = orderMatch ? orderMatch[1] : ""
    console.log("[v0] AXS Confirmation number:", confirmationNumber)

    // Extract event details - try multiple patterns
    let eventName = ""
    let venue = ""
    let city = ""
    let eventDate = ""
    
    // Pattern 1: "Order details for ARTIST - TYPE at VENUE scheduled on DATE TIME"
    const orderDetailsMatch = textBody.match(/Order details for\s+(.+?)\s+at\s+(.+?)\s+scheduled on\s+(\d{1,2}\/\d{1,2}\/\d{4})\s+(\d{1,2}:\d{2}\s*(?:AM|PM))/i)
    if (orderDetailsMatch) {
      let rawEventName = orderDetailsMatch[1].trim()
      venue = orderDetailsMatch[2].trim()
      const dateStr = orderDetailsMatch[3]
      const timeStr = orderDetailsMatch[4]
      
      // Simplify event name - remove presale type info
      eventName = rawEventName.split(/\s*-\s*/)[0].trim()
      eventName = eventName.replace(/\s+Presale$/i, "").trim()
      eventName = eventName.replace(/\s+Presents$/i, "").trim()
      
      const parsedDate = new Date(`${dateStr} ${timeStr}`)
      if (!isNaN(parsedDate.getTime())) {
        eventDate = parsedDate.toISOString()
      }
    }
    
    // Fallback: Try to get event name from subject line
    // Subject format: "Your AXS Order Confirmation for BUNT." or "AXS Order: ARTIST at VENUE"
    if (!eventName && subject) {
      const subjectMatch = subject.match(/(?:Order Confirmation for|Order:)\s+(.+?)(?:\s+at\s+|$)/i)
      if (subjectMatch) {
        eventName = subjectMatch[1].trim()
        eventName = eventName.replace(/\s+Presale$/i, "").trim()
        eventName = eventName.replace(/\s+Presents$/i, "").trim()
      }
    }
    
    // Fallback: Look for event name in body with different patterns
    if (!eventName) {
      // Pattern: "Event: ARTIST" or "Event Name: ARTIST"
      const eventNameMatch = textBody.match(/Event(?:\s+Name)?:\s*([^\n$]+?)(?:\s+at\s+|\s+on\s+|Quantity|Type|$)/i)
      if (eventNameMatch) {
        eventName = eventNameMatch[1].trim()
      }
    }
    
    // Look for venue if not found
    if (!venue) {
      // Pattern: "Venue: NAME" or "at VENUE on DATE"
      const venueMatch = textBody.match(/(?:Venue:\s*|at\s+)([A-Za-z0-9][\w\s'.&-]+?)(?:\s+on\s+\d|scheduled|$)/i)
      if (venueMatch) {
        venue = venueMatch[1].trim()
      }
    }
    
    // Look for date if not found
    if (!eventDate) {
      // Pattern: "MM/DD/YYYY HH:MM AM/PM" or "Month DD, YYYY"
      const dateMatch = textBody.match(/(\d{1,2}\/\d{1,2}\/\d{4})\s+(\d{1,2}:\d{2}\s*(?:AM|PM))/i)
      if (dateMatch) {
        const parsedDate = new Date(`${dateMatch[1]} ${dateMatch[2]}`)
        if (!isNaN(parsedDate.getTime())) {
          eventDate = parsedDate.toISOString()
        }
      }
    }
    
    console.log("[v0] AXS Event name:", eventName)
    console.log("[v0] AXS Venue:", venue)
    console.log("[v0] AXS Event date:", eventDate)

    // Extract ticket details from the table format
    // Format varies:
    // "6 Amex Presale Tickets™ GA Tier 2 $56.14 $336.84"
    // "4 Artist Presale General Admission 1 $59.50 $238.00"
    const seatGroups: { section: string; row: string; seatNumbers: string; quantity: number; lineTotal: number }[] = []
    
    // Pattern 1: GA tickets with tier - "6 Amex Presale Tickets™ GA Tier 2 $56.14 $336.84"
    const gaTierRegex = /(\d+)\s+[\w\s™]+?\s+(GA\s+Tier\s*\d*|General Admission\s*\d*)\s+\$([\d,.]+)\s+\$([\d,.]+)/gi
    let ticketMatch
    while ((ticketMatch = gaTierRegex.exec(textBody)) !== null) {
      const quantity = parseInt(ticketMatch[1])
      const section = ticketMatch[2]?.trim() || "GA"
      const lineTotal = parseFloat(ticketMatch[4].replace(",", ""))
      
      seatGroups.push({ section, row: "", seatNumbers: "", quantity, lineTotal })
      console.log("[v0] AXS Found GA tier ticket - Qty:", quantity, "Section:", section, "Total:", lineTotal)
    }
    
    // Pattern 2: Reserved seating - "2 VIP Package Section 101 Row A Seats 1-2 $150.00 $300.00"
    if (seatGroups.length === 0) {
      const reservedRegex = /(\d+)\s+[\w\s™]+?\s+(?:Section\s*)?(\d+\w*)\s+Row\s+(\w+)\s+Seats?\s+([\d\s,-]+)\s+\$([\d,.]+)\s+\$([\d,.]+)/gi
      while ((ticketMatch = reservedRegex.exec(textBody)) !== null) {
        const quantity = parseInt(ticketMatch[1])
        const section = ticketMatch[2]?.trim()
        const row = ticketMatch[3]?.trim() || ""
        const seatNumbers = ticketMatch[4]?.trim() || ""
        const lineTotal = parseFloat(ticketMatch[6].replace(",", ""))
        
        seatGroups.push({ section, row, seatNumbers, quantity, lineTotal })
        console.log("[v0] AXS Found reserved ticket - Qty:", quantity, "Section:", section, "Row:", row, "Seats:", seatNumbers, "Total:", lineTotal)
      }
    }
    
    // Pattern 3: Simple GA - "4 General Admission $50.00 $200.00"
    if (seatGroups.length === 0) {
      const simpleGaRegex = /(\d+)\s+[\w\s™]+?(General Admission)\s+\$([\d,.]+)\s+\$([\d,.]+)/gi
      while ((ticketMatch = simpleGaRegex.exec(textBody)) !== null) {
        const quantity = parseInt(ticketMatch[1])
        const section = ticketMatch[2]?.trim() || "GA"
        const lineTotal = parseFloat(ticketMatch[4].replace(",", ""))
        
        seatGroups.push({ section, row: "", seatNumbers: "", quantity, lineTotal })
        console.log("[v0] AXS Found simple GA ticket - Qty:", quantity, "Section:", section, "Total:", lineTotal)
      }
    }
    
    // Extract grand total - format: "Grand Total: $297.52" or "Total: $449.94"
    let totalCost = 0
    const totalMatch = textBody.match(/(?:Grand\s+)?Total:?\s*\$?([\d,]+\.?\d*)/i)
    if (totalMatch) {
      totalCost = parseFloat(totalMatch[1].replace(",", ""))
    }
    console.log("[v0] AXS Grand total:", totalCost)
    
    // If no tickets found from line items, try to extract section name and use total
    if (seatGroups.length === 0) {
      console.log("[v0] No AXS ticket line items found, trying fallback extraction")
      
      // Look for section/tier name in the email
      let section = "GA"
      const sectionMatch = textBody.match(/(GA\s+Tier\s*\d+|General Admission\s*\d*|VIP|Floor|Pit)/i)
      if (sectionMatch) {
        section = sectionMatch[1].trim()
      }
      
      // Try to find quantity from "Quantity: X" or "X Tickets" pattern
      let quantity = 1
      const qtyMatch = textBody.match(/(?:Quantity:?\s*|(\d+)\s+Tickets?)(\d+)?/i)
      if (qtyMatch) {
        quantity = parseInt(qtyMatch[2] || qtyMatch[1]) || 1
      }
      
      // If we have a total cost, create a ticket entry
      if (totalCost > 0) {
        seatGroups.push({ section, row: "", seatNumbers: "", quantity, lineTotal: totalCost })
        console.log("[v0] AXS Fallback ticket - Qty:", quantity, "Section:", section, "Total:", totalCost)
      }
    }
    
    // If still no tickets found, return null
    if (seatGroups.length === 0) {
      console.log("[v0] No AXS ticket groups found after fallback")
      return null
    }

    // Calculate total quantity across all seat groups
    const totalQuantity = seatGroups.reduce((sum, group) => sum + group.quantity, 0)
    
    // Create a parsed ticket for each seat group
    const parsedTickets: ParsedTicket[] = seatGroups.map((group) => {
      // Distribute grand total proportionally based on quantity
      const groupCost = totalQuantity > 0 ? (totalCost * group.quantity) / totalQuantity : 0
      const costPerTicket = group.quantity > 0 ? groupCost / group.quantity : 0
      
      return {
        eventName,
        eventDate,
        venue,
        city,
        section: group.section,
        row: group.row,
        seatNumbers: group.seatNumbers,
        quantity: group.quantity,
        costPerTicket: Math.round(costPerTicket * 100) / 100,
        totalCost: Math.round(groupCost * 100) / 100,
        confirmationNumber,
      }
    })

    console.log("[v0] Created", parsedTickets.length, "parsed AXS ticket(s) from email")
    return parsedTickets
  } catch (error) {
    console.error("[v0] Error parsing AXS email:", error)
    return null
  }
}

// Search for AXS confirmation emails
export async function searchAXSEmails(maxResults = 10): Promise<any[]> {
  console.log("[v0] searchAXSEmails called")
  try {
    const gmail = getGmailClient()
    
    // Search query for AXS order confirmations - search for 1 year back
    const query = 'from:axs.com "confirmation number" newer_than:365d'
    console.log("[v0] Searching AXS with query:", query)
    
    const response = await gmail.users.messages.list({
      userId: "me",
      q: query,
      maxResults,
    })
    
    console.log("[v0] AXS Gmail API response received, messages:", response.data.messages?.length || 0)
    return response.data.messages || []
  } catch (error) {
    console.error("[v0] Error in searchAXSEmails:", error)
    throw error
  }
}

// Get email metadata
export function getEmailMetadata(email: any): {
  emailId: string
  emailSubject: string
  emailDate: string
  rawEmailSnippet: string
} {
  const headers = email.payload?.headers || []
  const subject = headers.find((h: any) => h.name === "Subject")?.value || ""
  const date = headers.find((h: any) => h.name === "Date")?.value || ""

  return {
    emailId: email.id,
    emailSubject: subject,
    emailDate: date ? new Date(date).toISOString() : new Date().toISOString(),
    rawEmailSnippet: email.snippet || "",
  }
}
