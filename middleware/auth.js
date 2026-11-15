const jwt = require("jsonwebtoken");

module.exports = (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Bitte melde dich an." });

  try {
    const payload = jwt.verify(token, process.env.JWTPRIVATEKEY);
    if (!payload._id) return res.status(401).json({ message: "Ungueltiges Token." });
    req.userId = payload._id;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Sitzung abgelaufen oder ungueltig." });
  }
};
