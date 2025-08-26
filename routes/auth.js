
const router = require('express').Router();
const authController = require('../controllers/auth/authController');
const csrf = require('csurf');
const csrfProtection = csrf({ cookie: true });
const expressValidator = require('express-validator');
const config = require("../config/config.js");
const jwt = require("jsonwebtoken");


router.use(expressValidator());
router.get('/',function(req, res) {
  res.send('respond with a resource');
});
function checkAuthentication(req,res,next){
  if(req.session.token){
    next();
  } else{
    res.redirect("/auth/signin");
  }
}
function checkAuthifLogin(req,res,next){
  if(!req.session.token){
    next();
  } else{
    res.redirect("/admin/dashboard");
  }
}
router.get('/signin',csrfProtection,checkAuthifLogin,authController.signinview);
router.get('/logout', function(req, res){
  req.logout();
  res.redirect('/auth/signin');
});
router.post('/signin', authController.signin);
router.post('/storeList', authController.storeList);
router.post('/finalCompanyLogin', authController.finalCompanyLogin);
router.post('/addClient', authController.addClient);
router.post('/addStore', authController.addStore);
router.get('/home',checkAuthentication, function(req, res, next) {
  res.render('home/dashboard') 
});


//Use the ApiKey and APISecret from config.js
const payload = {
  iss: config.APIKey,
  exp: ((new Date()).getTime() + 5000)
};
const token = jwt.sign(payload, "7_Smw4YfS_K0jCl2AuWOnw");

function addToken(req, res, next) {
  req.body["token"] = token;
  next();
}

router.get('/forgetpassword',csrfProtection,checkAuthifLogin,authController.forgetpasswordview);
router.post('/forgetpassword', authController.forgetpassword);
router.get('/resetpassword/:id/:token', authController.resetpasswordview);
router.post('/resetpassword/:id/:token', authController.resetpassword);

module.exports = router , addToken;
