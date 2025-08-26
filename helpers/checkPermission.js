var models = require('../models');

const checkRolePermission = async (permissionData, moduleId, permissionId) => {
    try {
      const rolePermission = JSON.parse(permissionData || '[]');
  
      console.log("🔍 Permission Data:", JSON.stringify(rolePermission, null, 2));
      console.log("🔢 Module ID:", moduleId);
      console.log("🛂 Permission ID:", permissionId);
  
      const hasPermission = rolePermission.some(permission =>
        Number(permission.moduleId) === Number(moduleId) &&
        Number(permission.permissionId) === Number(permissionId)
      );
  
      console.log(`✅ Has Permission: ${hasPermission}`);
      return hasPermission;
  
    } catch (error) {
      console.error("💥 Error parsing permissionData:", error);
      return false;
    }
  };

module.exports = checkRolePermission;