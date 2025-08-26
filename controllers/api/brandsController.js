var models = require('../../models');
const jwt = require("jsonwebtoken");
const SECRET = process.env.SECRET;
const log = require("../../helpers/logErrorData");
var imageHelper = require("../../helpers/uploadImage");
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 600 });

/**
* Description:  Brand List
* @param req
* @param res brand list with jwt token
* Developer:Biswajit Pal Kabi
**/

const brandList = async (req, res) => {
    try {
        let token = req.headers["token"];
        const companyId = req.body.companyId;
        jwt.verify(token, SECRET, async (err, decoded) => {
            if (err) {
                res.json("Invalid Token");
            } else {
                if (companyId && companyId != '' && companyId != null) {
                    const cacheKey = `brandList_${companyId}`;
                    const cachedData = cache.get(cacheKey);
                    if (cachedData) {
                        return res.status(200).send(cachedData);
                    }
                    let brandList = await models.client.findAll({ where: { companyId: companyId, status: "active" }, order: [['sequence', 'ASC']] });
                    let list = [];
                    if (brandList.length > 0) {
                        for (let bl of brandList) {
                            let image = '';
                            if (bl.id == 1) {
                                image = 'wowmomo.jpg';
                            } else if (bl.id == 2) {
                                image = 'wowchaina.jpg';
                            } else if (bl.id == 4) {
                                image = 'wowchicken.jpg';
                            } else if (bl.id == 11) {
                                image = 'wowkulfi.jpg';
                            } else if (bl.id == 16) {
                                image = 'food_court.jpeg';
                            }
                            list.push({
                                id: bl.id,
                                name: bl.name,
                                email: bl.email,
                                image: image ? `${req.app.locals.adminbaseurl}client/${image}` : `${req.app.locals.adminbaseurl}noimage.png`,
                                address: bl.address,
                                description: bl.description
                            });
                        }
                    }

                    if (list.length > 0) {
                        const response = {
                            success: true,
                            details: JSON.parse(JSON.stringify(list)),
                            errorNode: {
                                errorCode: 0,
                                errorMsg: "No Error"
                            }
                        };
                        cache.set(cacheKey, response);
                        return res.status(200).send(response);
                    } else {
                        return res.status(200).send({ success: false, details: [], message: "NO brand found", errorNode: { errorCode: 1, errorMsg: "NO brand found" } });
                    }
                } else {
                    return res.status(200).send({ success: false, details: [], message: "Company id is required", errorNode: { errorCode: 1, errorMsg: "Company id is required" } });
                }
            }
        });
    } catch (error) {
        console.error('Error in brandList:', error);
        await log.errorInformationLog(error, 'brandController/brandList');
        return res.status(500).send({ success: false, details: [], errorNode: { errorCode: 1, errorMsg: "Internal server error" } });
    }
};

module.exports = {
    brandList
};