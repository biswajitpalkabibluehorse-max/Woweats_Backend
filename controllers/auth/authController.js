var models = require('../../models/index');
var bcrypt = require('bcrypt-nodejs');
var jwt = require('jsonwebtoken');
var SECRET = process.env.SECRET;
var flash = require('connect-flash');
var Sequelize = require("sequelize");
const nodemailer = require("nodemailer");
const Op = Sequelize.Op
var multiparty = require('multiparty');
const helper = require('../../helpers/helper_functions');

const signinview = async function (req, res, next) {
	res.render('login/index', { csrfToken: req.csrfToken(), errors: req.flash('errors'), loginerrors: '', messages: req.flash('message'), lmessages: req.flash('lmessage') });
};

const signin = function (req, res, next) {
	if (req.body.username == '' && req.body.password == '') {
		req.flash("errors", "All fields are require");
		return res.redirect("/auth/signin");
	} else {
		existingEmail = models.admins.findOne({
			where: { username: req.body.username },
		});
		existingEmail.then(async function (users) {
			if (users != null) {
				if (!bcrypt.compareSync(req.body.password, users.password)) {
					req.flash('errors', "Incorrect Credentials");
					return res.redirect('/auth/signin');
				} else {
					if (req.body.username == users.username) {
						let permissions = [];
						let rolePermissions = [];
						let newRolePermission = [];
						let adminRoleDetails = {};
						if (users.roleId && users.roleId != null && users.roleId != '') {
							adminRoleDetails = await models.roles.findOne({ attributes: ["id", "role", 'slug'], where: { id: users.roleId} });
							rolePermissions = await models.roleHasPermissions.findAll({
								// attributes: ['id'],
								// include: [{
								// 	model: models.modules,
								// 	attributes: ['id'],
								// 	required: false,
								// },
								// {
								// 	model: models.permissionAttribute,
								// 	attributes: ['id'],
								// 	required: false,
								// }
								// ],
								where: { roleId: users.roleId }
							});
							// newRolePermission = await models.rolePermission.findAll({								
							// 	where: { role_id: users.roleId }
							// });
						}

						let userRole = '';
						if (adminRoleDetails && adminRoleDetails.role == 'superAdmin') {
							userRole = adminRoleDetails.role;
						} else {
							if (rolePermissions.length == 0) {
								req.flash('errors', "Should Assign Access Permission");
								return res.redirect('/auth/signin');
							}
							userRole = adminRoleDetails ? adminRoleDetails.role : '';
							 console.log("--------------------------------" + JSON.stringify(rolePermissions));
							// if (newRolePermission.length == 0) {
							// 	req.flash('errors', "Should Assign Access Permission");
							// 	return res.redirect('/auth/signin');
							// } 
							
							// userRole = adminRoleDetails ? adminRoleDetails.role : '';
							// console.log("--------------------------------" + JSON.stringify(newRolePermission));
							
						}
						delete users.password;
						users.image = (users.image != '' && users.image != null) ? req.app.locals.baseurl + 'admin/admins/' + users.id + '/' + users.image : req.app.locals.baseurl + 'admin/admins/user.png';
						var user = users.toJSON();
						req.session.user = user;
						req.session.permissions = permissions;
						req.session.rolePermissions = JSON.parse(JSON.stringify(rolePermissions));
						req.session.role = userRole;
						req.session.storeId = user.storeId;
						var token = jwt.sign({ users }, SECRET);
						req.session.token = token;
						return res.redirect('/admin/dashboard');
					} else {
						req.flash('errors', "Incorrect Credentials");
						return res.redirect('/auth/signin');
					}
				}
			} else {
				req.flash('errors', "Incorrect Credentials");
				return res.redirect('/auth/signin');
			}
		});
	}
};

const signup = function (req, res, next) {
	var user = req.body;
	var users = null;
	req.checkBody('email', 'Email Id Required').isEmail();
	req.checkBody('phone', 'Phone No Required').notEmpty();
	req.checkBody('password', 'Password Required').notEmpty();
	req.getValidationResult().then(function (result) {
		if (!result.isEmpty()) {
			var errors = result.array().map(function (elem) {
				return elem.msg;
			});
			req.flash('errors', errors);
			return res.redirect('/auth/signup');
		} else {
			var password = user.password;
			var hash = bcrypt.hashSync(password);
			var duplicate = models.admins.findOne({
				[Op.or]: [
					{ email: email },
					{ phone: phone }
				]
			}).then(function (duplicate) {
				if (duplicate) {
					req.flash('errors', 'Email Id Already Exists');
					return res.redirect('/auth/signup');
				} else {
					models.admin_user.create({
						email: user.email,
						password: hash,
						phone: user.phone,
						status: 'inactive'
					}).then(function (admin_user) {
						req.flash('info', 'User Successfully Created');
						return res.redirect('/auth/signin');
					}).catch(function (error) {
						return res.send(error);
					});
				}
			}).catch(function (error) {
				return res.send(error);
			});
		}
	});
};

const forgetpasswordview = function (req, res, next) {
	res.render('login/forgetpassword', { csrfToken: req.csrfToken(), errors: req.flash('errors'), loginerrors: '', messages: req.flash('message'), lmessages: req.flash('lmessage') });
};

const forgetpassword = function (req, res, next) {
	req.checkBody('username', 'User name is Required').notEmpty();
	verifyemail = models.admins.findOne({ where: { username: req.body.username } });
	verifyemail.then(async function (users) {
		if (users != null) {
			const jwtsecret = SECRET + users.password;
			const payload = {
				username: users.username,
				id: users.id
			};

			const token = jwt.sign(payload, jwtsecret, { expiresIn: '5m' });
			const link = `http://localhost:3309/auth/resetpassword/${users.id}/${token}`;
			var transporter = nodemailer.createTransport({
				service: 'gmail',
				auth: {
					user: 'iamnodedeveloper@gmail.com',
					pass: 'Developer@node'
				}
			});

			var mailOptions = {
				from: '"Zbrdst Express" <iamnodedeveloper@gmail.com>',
				to: users.username,
				subject: 'Reset Password Link',
				html: `<!DOCTYPE html>
				<html lang="en">
				<head>
					<meta charset="UTF-8">
					<meta http-equiv="X-UA-Compatible" content="IE=edge">
					<meta name="viewport" content="width=device-width, initial-scale=1.0">
					<link rel="preconnect" href="https://fonts.googleapis.com">
					<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
					<link href="https://fonts.googleapis.com/css2?family=STIX+Two+Text:ital@1&display=swap" rel="stylesheet">
				</head>
				<body style="background-color: rgb(229, 250, 249); font-family: 'STIX Two Text', serif;">
					<center>
					<br><br><br>
						<div style="background-color: white; margin:10px 5vw; border-radius: 10px; box-shadow: 0 8px 16px 0 rgba(0,0,0,0.2), 0 6px 20px 0 rgba(0,0,0,0.19);">
						<img style="padding-top: 30px; height:60px" src="https://wip.tezcommerce.com:3304/admin/images/logo.png">
							<h1 style="padding-top: 30px; padding-left: 2vw; padding-right: 2vw;">You have requested to reset your password</h1>
							<p style="padding-left: 2vw; padding-right: 2vw; margin-top: 40px; margin-bottom: 30px;">
								We cannot simply send you your old password. A unique link to reset your password has been generated for you. To reset your password, click the following link and follow the instructions. This link will be expired after 5 minutes.
							</p>
							<div style="padding-bottom: 40px;">
								<button class="hoverbtn" style="background-color: #40be44; border: none; color: white; padding: 13px 20px; text-align: center; text-decoration: none; display: inline-block; font-size: 16px; border-radius: 60px; cursor: pointer; box-shadow: 0 8px 16px 0 rgba(41, 41, 41, 0.2), 0 6px 20px 0 rgba(46, 46, 46, 0.19);"><a href="${link}" style="text-decoration: none; color: white;">Reset Password</a></button>
							</div>
						</div>
					<br><br><br>
					</center>
				</body>
				</html>`
			};

			transporter.sendMail(mailOptions, function (error, info) {
				if (error) {
					console.log(error);
				} else {
					req.flash('message', "Reset link has been sent to your email id");
					return res.redirect('back');
				}
			});

			req.flash('message', "Reset link has been sent to your email id");
			return res.redirect('back');
		} else {
			req.flash('errors', "User not exist");
			return res.redirect('back');
		}
	})
};

const resetpasswordview = (req, res, next) => {
	const id = req.params.id;
	const token = req.params.token;
	console.log("hhhhhhhhhhh" + id);
	console.log("jjjjjjjjjjj" + token);
	
	verifyid = models.admins.findOne({ where: { id: id } })
		.then(async (users) => {
			if (users != null) {
				// const jwtsecret = SECRET + users.password;
				console.log("kkkkkkkkkkkkkkkkkkkkkkk" );
				try {
					// const payload = jwt.verify(token, jwtsecret);
					console.log("llllllllllllllllllllllllll" );
					res.render('login/resetpassword', { username: users.username, id: users.id ,errors: req.flash('errors'), messages: req.flash('message') });
					console.log("mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm" );
				} catch (error) {
					req.flash('errors', "Invelid User Id");
				}
			} else {
				req.flash('errors', "Invelid User Id");
				return res.redirect('back');
			}
		})


};

const resetpassword = (req, res, next) => {
	const id = req.params.id;
	const token = req.params.token;
	let password = req.body.password;
	let password2 = req.body.password2;
	verifyid = models.admins.findOne({ where: { id: id } })
		.then(async (users) => {
			if (users != null) {
				// const jwtsecret = SECRET + users.password;
				try {
					// const payload = jwt.verify(token, jwtsecret);
					if (password == password2) {
						const passwordhash = bcrypt.hashSync(password);
						models.admins.update({ password: passwordhash }, { where: { id: id } });

						req.flash('message', "Password successfully changed");
						return res.redirect('/auth/signin');

					} else {

						req.flash('errors', "Password and Confirm password does't match");
						return res.redirect('back');
					}
				} catch (error) {
					req.flash('errors', "Invalid User Id");
					return res.redirect('back');
				}
			} else {
				req.flash('errors', "Invelid User Id");
				return res.redirect('back');
			}
		})
};
const storeList = async function (req, res, next) {
	var companyId = req.body.companyId;
	var clientId = req.body.clientId;
	var userId = req.body.userId;

	try {
		var storeList = await models.stores.findAll({ where: { companyId: companyId, clientId: clientId, status: { [Op.ne]: 'Archive' } } });
		if (storeList.length > 0) {
			return res.render('login/store/storelist', {
				title: 'Select Store',
				arrData: '',
				storeList: storeList,
				companyId: companyId,
				userId: userId,
				messages: req.flash('info'),
				errors: req.flash('errors')
			});
		} else {
			var clientList = await models.client.findAll({ where: { companyId: companyId, status: { [Op.ne]: 'archive' } } });
			req.flash('info', 'Please create at least one store');
			return res.render('login/store/addstore', {
				title: 'Add Store',
				arrData: '',
				companyId: companyId,
				clientList: clientList,
				userId: userId,
				messages: req.flash('info'),
				errors: req.flash('errors')
			});
		}
	} catch (error) {
		req.flash('errors', 'something went wrong');
		return res.redirect('back');
	}
};

const addClient = async function (req, res, next) {
	var form = new multiparty.Form();
	form.parse(req, async function (err, fields, files) {
		const passwordhash = bcrypt.hashSync(fields.password[0]);
		const adminCheckEmail = await models.admins.findAll({ where: { email: fields.email[0] } });
		if (adminCheckEmail.length <= 0) {
			const adminCheckMobile = await models.admins.findAll({ where: { mobile: fields.mobile[0] } });
			if (adminCheckMobile.length <= 0) {
				await models.client.create({
					name: fields.name[0],
					email: fields.email[0],
					mobile: fields.mobile[0],
					address: fields.address[0],
					password: passwordhash,
					companyId: fields.companyId[0],
					createdAt: Date.now(),
				}).then(async function (value) {
					if (value) {
						await models.admins.create({
							username: fields.email[0],
							adminName: fields.name[0],
							storeId: 100,
							email: fields.email[0],
							mobile: fields.mobile[0],
							address: fields.address[0],
							password: passwordhash,
							status: 'active',
							userProperty: 'client',
							propertyId: value.id,
							createdAt: Date.now()
						}).then(async function (val) {
							if (files.image[0].originalFilename != '' && files.image[0].originalFilename != null) {
								var adminImage = Date.now() + files.image[0].originalFilename;
								var ImageExt = adminImage.split('.').pop();
								var adminImageWithEXT = Date.now() + files.image[0] + "." + ImageExt;
								var finalAdminImage = adminImageWithEXT.replace("[object Object]", "");
								helper.createDirectory('public/admin/profile/');
								var tempPath = files.image[0].path;
								var fileName = finalAdminImage;
								var targetPath = fileName;
								helper.uploadProfileImageFiles(tempPath, targetPath);
								await models.admins.update({
									image: finalAdminImage
								}, { where: { id: val.id } });
							}
						})
						if (files.image[0].originalFilename != '' && files.image[0].originalFilename != null) {
							var clientImage = Date.now() + files.image[0].originalFilename;
							var ImageExt = clientImage.split('.').pop();
							var clientImageWithEXT = Date.now() + files.image[0] + "." + ImageExt;
							var finalclientImage = clientImageWithEXT.replace("[object Object]", "");
							helper.createDirectory('public/admin/client/');
							var tempPath = files.image[0].path;
							var fileName = finalclientImage;
							var targetPath = fileName;
							helper.uploadClientImageFiles(tempPath, targetPath);

							await models.client.update({
								image: finalclientImage
							}, { where: { id: value.id } }).then(async function (val) {
								if (val) {
									req.flash('info', 'Successfully our client created');
									var clientList = await models.client.findAll({ where: { companyId: fields.companyId[0], status: { [Op.ne]: 'archive' } } });
									return res.render('login/client/clientlist', {
										title: 'Select Brand',
										arrData: '',
										companyId: fields.companyId[0],
										userId: fields.userId[0],
										clientList: clientList,
										messages: req.flash('info'),
										errors: req.flash('errors')
									});
								}
							}).catch(function (error) {
								req.flash('errors', 'Something went wrong');
							});
						}
					} else {
						req.flash('info', 'Successfully our client created');
						return res.redirect('/auth/signin');
					}
				}).catch(function (error) {
					console.log(error);
					req.flash('errors', 'Somethings went wrong');
				});
			} else {
				req.flash('errors', 'This mobile number already exit');
				res.redirect('back');
			}
		} else {
			req.flash('errors', 'This email id already exit');
			res.redirect('back');
		}
	});
};

const addStore = async function (req, res, next) {
	try {
		var form = new multiparty.Form();
		form.parse(req, async function (err, fields, files) {
			await models.stores.create({
				companyId: fields.companyId[0],
				clientId: fields.clientId[0],
				storeCode: fields.storeCode[0],
				cCode: fields.storeCode[0],
				storeName: fields.storeName[0],
				storeOwner: fields.storeOwner[0],
				email: fields.email[0],
				mobile: fields.mobile[0],
				siteURL: fields.siteURL[0],
				copyright: fields.copyright[0],
				version: fields.version[0],
				location: fields.location[0],
				country: fields.country[0],
				address: fields.address[0],
				latitude: fields.latitude[0],
				longitude: fields.longitude[0],
				facebookLink: fields.facebookLink[0],
				instagramLink: fields.instagramLink[0],
				twitterLink: fields.twitterLink[0],
				otherLink: fields.otherLink[0],
				status: fields.status[0],
				createdAt: Date.now(),
			}).then(async function (value) {
				if (value) {
					if (files.image[0].originalFilename != '' && files.image[0].originalFilename != null) {
						var storeImage = Date.now() + files.image[0].originalFilename;
						var ImageExt = storeImage.split('.').pop();
						var storeImageWithEXT = Date.now() + files.image[0] + "." + ImageExt;
						var finalstoreImage = storeImageWithEXT.replace("[object Object]", "");
						helper.createDirectory('public/admin/stores/');
						var tempPath = files.image[0].path;
						var fileName = finalstoreImage;
						var targetPath = fileName;
						helper.uploadLogoImage(tempPath, targetPath);

						await models.stores.update({
							logo: finalstoreImage
						}, { where: { id: value.id } }).then(async function (val) {
							if (val) {
								req.flash('info', 'Successfully our store created');
								var storeList = await models.stores.findAll({ where: { companyId: fields.companyId[0], clientId: fields.clientId[0], status: { [Op.ne]: 'Archive' } } });
								return res.render('login/store/storelist', {
									title: 'Select Store',
									arrData: '',
									storeList: storeList,
									companyId: fields.companyId[0],
									userId: fields.userId[0],
									messages: req.flash('info'),
									errors: req.flash('errors')
								});
							}
						}).catch(function (error) {
							req.flash('errors', 'Something went wrong');
						});
					}
				}
			}).catch(function (error) {
				console.log(error);
				req.flash('errors', 'Somethings went wrong');
			});
		});
	} catch (error) {
		req.flash('errors', 'something went wrong');
		return res.redirect('back');
	}
};

const finalCompanyLogin = async function (req, res, next) {
	var userId = req.body.userId;
	var storeId = req.body.storeId;
	try {
		let users = await models.admins.findOne({ where: { id: userId } });
		let permissions = [];
		let rolePermissions = [];
		let adminRoleDetails = {};
		if (users.roleId && users.roleId != null && users.roleId != '') {
			adminRoleDetails = await models.roles.findOne({ attributes: ["id", "role", 'slug'], where: { id: users.roleId} });
			rolePermissions = await models.roleHasPermissions.findAll({
				attributes: ['id'],
				include: [{
					model: models.permissions,
					attributes: ['name'],
					required: false,
				}],
				where: { roleId: users.roleId}
			});
		}

		let userRole = '';
		if (adminRoleDetails && adminRoleDetails.role == 'superAdmin') {
			userRole = adminRoleDetails.role;
		} else {
			if (rolePermissions.length == 0) {
				req.flash('errors', "Should Assign Access Permission");
				return res.redirect('/auth/signin');
			} else {
				for (var i = 0; i < rolePermissions.length; i++) {
					permissions.push(rolePermissions[i].permission.name);
				}
			}
			userRole = adminRoleDetails ? adminRoleDetails.role : '';
		}
		delete users.password;
		users.image = (users.image != '' && users.image != null) ? req.app.locals.baseurl + 'admin/admins/' + users.id + '/' + users.image : req.app.locals.baseurl + 'admin/admins/user.png';
		var user = users.toJSON();
		req.session.user = user;
		req.session.permissions = permissions;
		req.session.role = userRole;
		req.session.user.storeId = storeId;
		var token = jwt.sign({ users }, SECRET);
		req.session.token = token;
		return res.redirect('/admin/dashboard');
	} catch (error) {
		req.flash('errors', 'something went wrong');
		return res.redirect('back');
	}
};

module.exports = {
    signinview,
    signin,
    signup,
    forgetpasswordview,
    forgetpassword,
    resetpasswordview,
    resetpassword,
    storeList,
    addClient,
    addStore,
    finalCompanyLogin
};