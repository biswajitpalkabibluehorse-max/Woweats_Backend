const jwt = require("jsonwebtoken");
const jwtSecret = process.env.SECRET;

module.exports = async (req, res, next) => {
  const token = req.session.token;
  console.log(token)
  if (!token){
    // req.flash("errors", "No Token Provided");
    req.flash("errors", "");
    return res.redirect('/auth/signin');
  }
  try {
    const data = jwt.verify(token, jwtSecret);
    console.log(data)
    req.user = data;
    next();
  } catch (err) {
    req.flash("errors", "Invalid Token");
    return res.redirect('/auth/signin');
  }
}
