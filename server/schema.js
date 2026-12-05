// Single source of truth for admin collections. The admin UI renders from this.
export const REPAIR_STATUSES = [
  ["received", "Received"],
  ["diagnosing", "Diagnosing"],
  ["quote_sent", "Quotation shared"],
  ["approved", "Approved – repair queued"],
  ["in_repair", "Repair in progress"],
  ["waiting_parts", "Waiting for parts"],
  ["quality_check", "Quality check"],
  ["ready", "Ready for pickup / delivery"],
  ["delivered", "Delivered"],
  ["cancelled", "Cancelled"],
];

export const BRANDS = ["Apple", "Samsung", "OnePlus", "Google Pixel", "Xiaomi", "Oppo", "Vivo", "Realme", "Motorola", "Other"];
export const PROBLEMS = [
  "Screen and display replacement", "Battery replacement", "Charging port repair", "Motherboard repair",
  "Water damage repair", "Camera repair", "Speaker and microphone repair", "Software troubleshooting",
  "Data recovery", "Keyboard and trackpad repair", "Storage upgrades", "Device diagnostics", "Other",
];

const f = (key, label, type = "text", extra = {}) => ({ key, label, type, ...extra });
const sel = (key, label, options, extra = {}) => ({ key, label, type: "select", options, ...extra });
const opts = (arr) => arr.map((v) => (Array.isArray(v) ? v : [v, v]));

export const COLLECTIONS = {
  repairs: {
    label: "Repairs & job cards", singular: "Repair job card", prefix: "R", group: "Repairs",
    columns: ["id", "name", "mobile", "brand", "model", "status", "technician", "createdAt"],
    fields: [
      f("name", "Customer name", "text", { required: true }),
      f("mobile", "Mobile number", "tel", { required: true }),
      f("email", "Email", "email"),
      sel("brand", "Device brand", opts(BRANDS)),
      f("model", "Device model"),
      sel("problemType", "Type of problem", opts(PROBLEMS)),
      f("description", "Problem description", "textarea"),
      f("photos", "Device photographs", "photos", { readonly: true }),
      f("pickup", "Pickup required", "bool"),
      f("rentalPhone", "Temporary rental phone requested", "bool"),
      f("preferredDate", "Preferred date", "date"),
      f("location", "Location", "text"),
      sel("status", "Repair status (shown on tracking page)", REPAIR_STATUSES),
      f("technician", "Assigned technician", "technician"),
      f("diagnosis", "Diagnosis / job notes", "textarea"),
      f("quoteAmount", "Quotation amount (₹)", "text"),
      sel("quoteStatus", "Quotation status", opts(["Not sent", "Sent", "Approved", "Declined"])),
      f("estimatedReady", "Estimated ready date", "date"),
      f("rentalPhoneIssued", "Rental phone issued (model / IMEI)", "text"),
      f("publicNote", "Note to customer (shown on tracking page)", "textarea"),
      f("internalNotes", "Internal notes", "textarea"),
      f("history", "Status history", "history", { readonly: true }),
    ],
  },
  customers: {
    label: "Customer database", singular: "Customer", prefix: "C", group: "Customers",
    columns: ["name", "mobile", "email", "type", "location", "lastSeen"],
    fields: [
      f("name", "Name", "text", { required: true }),
      f("mobile", "Mobile number", "tel", { required: true }),
      f("email", "Email", "email"),
      sel("type", "Type", opts(["Individual", "Company"])),
      f("location", "Location"),
      f("sources", "Enquiry history", "text", { readonly: true }),
      f("notes", "Notes", "textarea"),
    ],
  },
  rentals: {
    label: "Rental bookings", singular: "Rental booking", prefix: "E", group: "Rentals",
    columns: ["id", "orgName", "mobile", "equipment", "quantity", "startDate", "endDate", "status"],
    fields: [
      f("orgName", "Individual or company name", "text", { required: true }),
      f("contactPerson", "Contact person"),
      f("mobile", "Mobile number", "tel", { required: true }),
      f("email", "Email", "email"),
      f("equipment", "Equipment required", "textarea"),
      f("quantity", "Quantity"),
      f("startDate", "Rental start date", "date"),
      f("endDate", "Rental end date", "date"),
      f("deliveryLocation", "Delivery location"),
      f("additional", "Additional requirements", "textarea"),
      sel("status", "Booking status", opts(["New enquiry", "Quotation shared", "Confirmed", "Out on rent", "Returned", "Cancelled"])),
      f("quoteAmount", "Quotation (₹)"),
      f("assignedItems", "Assigned items / serials", "textarea"),
      f("returnDate", "Actual return date", "date"),
      f("depositAmount", "Security deposit (₹)"),
      sel("depositStatus", "Deposit status", opts(["Not collected", "Held", "Refunded", "Adjusted"])),
      f("internalNotes", "Internal notes", "textarea"),
    ],
  },
  equipment: {
    label: "Rental inventory", singular: "Equipment item", prefix: "Q", group: "Rentals",
    columns: ["name", "category", "totalQty", "availableQty", "rateDaily", "rateMonthly"],
    fields: [
      f("name", "Item name", "text", { required: true }),
      sel("category", "Category", opts(["Computers", "Displays", "Mobiles & tablets", "Storage", "Scanners & printers", "Projectors", "Peripherals & cables", "Networking", "Power", "Other"])),
      f("totalQty", "Total quantity", "number"),
      f("availableQty", "Available now", "number"),
      f("rateDaily", "Daily rate (₹)"),
      f("rateWeekly", "Weekly rate (₹)"),
      f("rateMonthly", "Monthly rate (₹)"),
      f("deposit", "Security deposit (₹)"),
      f("serials", "Serial numbers / asset tags", "textarea"),
      f("notes", "Notes", "textarea"),
    ],
  },
  accessories: {
    label: "Accessories catalogue", singular: "Accessory", prefix: "A", group: "Store",
    columns: ["name", "group", "price", "stock", "visible"],
    fields: [
      f("name", "Product name", "text", { required: true }),
      sel("group", "Catalogue group", opts(["Mobile accessories", "Laptop & computer accessories", "Office & IT accessories"])),
      f("description", "Short description", "textarea"),
      f("price", "Price shown on website (leave blank for 'Contact for price')"),
      f("stock", "Stock quantity", "number"),
      f("visible", "Show on website", "bool"),
    ],
  },
  sales: {
    label: "Sales enquiries", singular: "Sales enquiry", prefix: "S", group: "Store",
    columns: ["id", "name", "mobile", "items", "status", "createdAt"],
    fields: [
      f("name", "Name", "text", { required: true }),
      f("mobile", "Mobile number", "tel", { required: true }),
      f("email", "Email", "email"),
      f("items", "Items requested", "textarea"),
      f("notes", "Customer notes", "textarea"),
      sel("status", "Status", opts(["New", "Quoted", "Sold", "Closed"])),
      f("quoteAmount", "Quoted amount (₹)"),
      f("internalNotes", "Internal notes", "textarea"),
    ],
  },
  corporate: {
    label: "Corporate clients", singular: "Corporate enquiry", prefix: "B", group: "Corporate",
    columns: ["id", "company", "contactPerson", "mobile", "status", "createdAt"],
    fields: [
      f("company", "Company name", "text", { required: true }),
      f("contactPerson", "Contact person"),
      f("mobile", "Mobile number", "tel", { required: true }),
      f("email", "Email", "email"),
      f("requirements", "Requirements", "text"),
      f("quantity", "Approx. quantity / team size"),
      f("timeline", "Timeline"),
      f("details", "Details", "textarea"),
      sel("status", "Status", opts(["New", "Contacted", "Proposal shared", "Active client", "Closed"])),
      f("internalNotes", "Account notes", "textarea"),
    ],
  },
  invoices: {
    label: "Payments & invoices", singular: "Invoice", prefix: "I", group: "Accounts",
    columns: ["id", "date", "customer", "linkedRef", "amount", "paid", "status"],
    fields: [
      f("date", "Invoice date", "date"),
      f("customer", "Customer / company", "text", { required: true }),
      f("mobile", "Mobile number", "tel"),
      f("linkedRef", "Linked reference (repair / rental / sale)"),
      f("description", "Description", "textarea"),
      f("amount", "Invoice amount (₹)", "number"),
      f("paid", "Amount paid (₹)", "number"),
      sel("method", "Payment method", opts(["", "Cash", "UPI", "Card", "Bank transfer", "Other"])),
      sel("status", "Status", opts(["Unpaid", "Part paid", "Paid", "Refunded"])),
      f("notes", "Notes", "textarea"),
    ],
  },
  feedback: {
    label: "Customer feedback", singular: "Feedback", prefix: "F", group: "Customers",
    columns: ["id", "name", "rating", "message", "status", "createdAt"],
    fields: [
      f("name", "Name", "text", { required: true }),
      f("mobile", "Mobile number", "tel"),
      f("linkedRef", "Repair / rental reference"),
      f("rating", "Rating given (1–5)", "number"),
      f("message", "Feedback", "textarea"),
      sel("status", "Status", opts(["New", "Reviewed", "Follow-up needed", "Resolved"])),
      f("internalNotes", "Internal notes", "textarea"),
    ],
  },
  technicians: {
    label: "Technicians", singular: "Technician", prefix: "T", group: "Team",
    columns: ["name", "mobile", "skills", "active"],
    fields: [
      f("name", "Name", "text", { required: true }),
      f("mobile", "Mobile number", "tel"),
      f("skills", "Skills / devices"),
      f("active", "Active", "bool"),
    ],
  },
};

export const ACCESSORY_SEED = [
  ["Mobile accessories", ["Chargers", "Charging cables", "Power banks", "Mobile cases", "Screen protectors", "Earphones", "Headphones", "Mobile holders", "Wireless chargers"]],
  ["Laptop & computer accessories", ["Laptop chargers", "USB drives", "External hard disks", "SSDs", "Keyboards", "Mouse", "Laptop bags", "Laptop stands", "Cooling pads", "Docking stations", "USB hubs", "Type-C connectors", "HDMI adapters", "Display connectors"]],
  ["Office & IT accessories", ["Extension boards", "Power cords", "LAN cables", "Network accessories", "Cable organizers", "Computer peripherals", "Printer accessories", "Other office technology essentials"]],
];

export const EQUIPMENT_SEED = [
  ["Laptops", "Computers"], ["MacBooks", "Computers"], ["Desktop computers", "Computers"], ["Computer monitors", "Displays"],
  ["Mobile phones", "Mobiles & tablets"], ["Temporary iPhone (repair stand-by)", "Mobiles & tablets"], ["Temporary Android phone (repair stand-by)", "Mobiles & tablets"],
  ["Tablets", "Mobiles & tablets"], ["External hard disks", "Storage"], ["External SSDs", "Storage"],
  ["High-speed document scanners", "Scanners & printers"], ["Printers", "Scanners & printers"], ["Projectors", "Projectors"],
  ["Keyboards and mouse", "Peripherals & cables"], ["Laptop chargers", "Power"], ["Mobile chargers", "Power"],
  ["HDMI cables", "Peripherals & cables"], ["USB cables", "Peripherals & cables"], ["LAN cables", "Networking"],
  ["Extension cords", "Power"], ["Power adapters", "Power"], ["USB hubs", "Peripherals & cables"],
  ["Docking stations", "Peripherals & cables"], ["Network equipment", "Networking"],
];

export function seedFor(col) {
  const now = new Date().toISOString();
  if (col === "accessories") {
    const out = [];
    let n = 1;
    for (const [group, items] of ACCESSORY_SEED) for (const name of items) {
      out.push({ id: `A-${String(n++).padStart(3, "0")}`, name, group, description: "", price: "", stock: "", visible: true, createdAt: now, updatedAt: now });
    }
    return out;
  }
  if (col === "equipment") {
    return EQUIPMENT_SEED.map(([name, category], i) => ({ id: `Q-${String(i + 1).padStart(3, "0")}`, name, category, totalQty: "", availableQty: "", rateDaily: "", rateWeekly: "", rateMonthly: "", deposit: "", serials: "", notes: "", createdAt: now, updatedAt: now }));
  }
  return [];
}
