// Contact details and lists shared by the page, the form and the email templates.

export const SITE = {
  url: "https://www.padmalayaterryweaves.com",
  name: "Padmalaya Terryweaves",
  phoneDisplay: "+91 93705 88999",
  phoneTel: "+919370588999",
  whatsapp: "919370588999",
  waText: "Hello Padmalaya Terryweaves, I'd like a quote for ",
  enquiries: "enquiries@padmalayaterryweaves.com",
  helpdesk: "helpdesk@padmalayaterryweaves.com",
  street: "149/150, MIDC, Akkalkot Road",
  city: "Solapur, Maharashtra 413006",
  maps: "https://www.google.com/maps/search/?api=1&query=149%2F150+MIDC+Akkalkot+Road+Solapur+413006",
};

export const waLink = (text: string = SITE.waText) =>
  `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`;

export const PRODUCTS = ["Terry towels", "Napkins", "Bath mats", "Bath robes", "Jacquard chaddars", "Patta chaddars", "More than one"] as const;
export const TOPICS = [
  "Order status",
  "Change an order",
  "Delivery or dispatch",
  "Invoice or payment",
  "Quality complaint",
  "Something else",
] as const;
