var models = require('../models');

const adminRolePermission = async (userRole, userPermissions, moduleName) => {

  var userPermission = false;
  if (userRole && userRole == 'superadmin') {
    userPermission = true;
  } else {
    userPermission = !!userPermissions.find(permission => {
      return permission === moduleName
    })
  }
  return userPermission
};

module.exports = adminRolePermission;
