var models = require('../models');

const apiRolePermission = async (userId, userType, storeId) => {

  let rolePermissions = [];
  let permissions = [];
  let adminRoleDetails = {};
  if (userId && userId != null && userId != '') {
    if (storeId && storeId != null && storeId != '') {
      const adminDetails = await models.admins.findOne({ attributes: ["id", "roleId", 'username'], where: { id: userId, storeId: storeId } });      
      if (adminDetails) {
        if (adminDetails.roleId && adminDetails.roleId != null && adminDetails.roleId != '') {
          adminRoleDetails = await models.roles.findOne({ attributes: ["id", "name", 'slug'], where: { id: adminDetails.roleId, storeId: storeId } });
          rolePermissions = await models.roleHasPermissions.findAll({
            attributes: ['id'],
            include: [{
              model: models.permissions,
              attributes: ['name'],
              required: false,
            }],
            where: { roleId: adminDetails.roleId, storeId: storeId }
          });
        }
      }
    }
  }

  let userPermission = false;
  if (adminRoleDetails && adminRoleDetails.slug == 'superadmin') {
    userPermission = true;
  } else {
    if (rolePermissions.length == 0) {
      return false
    } else {    
      if (userType != '') {
        for (var i = 0; i < rolePermissions.length; i++) {
          permissions.push(rolePermissions[i].permission.name);
        }

        let adminRole = adminRoleDetails ? adminRoleDetails.slug : '';
        if (adminRole == 'superadmin') {
          userPermission = true;
        } else {
          userPermission = !!permissions.find(permission => {
            return permission === userType
          })
        }
      } else {
        let adminRole = adminRoleDetails ? adminRoleDetails.slug : '';
        if (adminRole == 'superadmin') {
          userPermission = true;
        }
      }
    }
  }
  return userPermission
};

module.exports = apiRolePermission;
