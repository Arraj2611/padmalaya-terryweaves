// Contact details and lists shared by the page, the form and the email templates.

export const SITE = {
  url: "https://www.padmalayaterryweaves.com",
  name: "Padmalaya Terryweaves",
  phoneDisplay: "+91 91850 45653",
  phoneTel: "+919185045653",
  whatsapp: "919185045653",
  waText: "Hello Padmalaya Terryweaves, I'd like a quote for ",
  enquiries: "enquiries@padmalayaterryweaves.com",
  helpdesk: "helpdesk@padmalayaterryweaves.com",
  street: "149/150, MIDC, Akkalkot Road",
  city: "Solapur, Maharashtra 413006",
  maps: "https://www.google.com/maps/search/?api=1&query=149%2F150+MIDC+Akkalkot+Road+Solapur+413006",
};

export const waLink = (text: string = SITE.waText) =>
  `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`;

export const PRODUCTS = ["Terry towels", "Napkins", "Napkin bouquets", "Bath mats", "Bath robes", "Jacquard chaddars", "Patta chaddars", "More than one"] as const;

// Placeholder for the order form's "Details" box, per product.
export const ORDER_HINTS: Record<(typeof PRODUCTS)[number], string> = {
  "Terry towels": "Size, GSM, colours, border, packing, delivery city",
  "Napkins": "Style, colours, quantity in dozens, delivery city",
  "Napkin bouquets": "Format, colours, logo or plain, quantity, event date, delivery city",
  "Bath mats": "Size, colours, packing, delivery city",
  "Bath robes": "Terry, waffle or sheared, white or cream, sizes, quantity, logo or plain, delivery city",
  "Jacquard chaddars": "Size, design, colours, packing, delivery city",
  "Patta chaddars": "Size, stripe colours, packing, delivery city",
  "More than one": "Products, sizes, GSM, colours, packing, delivery city",
};
export const TOPICS = [
  "Order status",
  "Change an order",
  "Delivery or dispatch",
  "Invoice or payment",
  "Quality complaint",
  "Something else",
] as const;
