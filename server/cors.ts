import cors from "cors";

export const corsMw = cors({
  origin: [/^https?:\/\/.*replit\.dev$/, /^https?:\/\/.*\.replit\.app$/], // adjust for your domains
  credentials: true,
  exposedHeaders: ["Content-Disposition"],
  allowedHeaders: ["Authorization", "Content-Type", "X-Requested-With"],
  methods: ["GET","POST","PUT","PATCH","DELETE","OPTIONS"]
});