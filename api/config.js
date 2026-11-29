export default function handler(req, res) {
  res.setHeader("Cache-Control", "public, max-age=300");
  res.status(200).json({
    googleMapsBrowserKey: process.env.GOOGLE_MAPS_BROWSER_KEY || ""
  });
}
