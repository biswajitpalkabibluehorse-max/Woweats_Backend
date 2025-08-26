var models = require('../../models');
var multiparty = require('multiparty');
const Sequelize = require("sequelize");
const Op = Sequelize.Op
const helper = require('../../helpers/helper_functions');
// const adminRolePermission = require("../../helpers/adminRolePermission");
var fs = require('file-system');


const roleList = async (req, res) => {
    let roleId = req.query?.roleId;
    var rolepermission = [];
    try {
        const roles = await models.roles.findAll({
            where: { id: { [Op.ne]: 1 }, status: "Yes" },
            order: [["id", "ASC"]],
        });

        roleId = roleId || roles[0]?.id;
        rolepermission = await models.roleHasPermissions.findAll({
           where: {roleId: roleId}
       })

       

        const moduleList = await models.modules.findAll({
            where: { status: "Yes" },
            include: [
                {
                    model: models.permissionAttribute,
                    as: "permissionAttributes",
                    attributes: ["id", "title"],
                    order: [["id", "ASC"]],
                },
            ],
            order: [["sequence", "ASC"]],
        });

        return res.render(`admin/role/list`, {
            title: "Role List",
            roleId,
            roleData: roles,
            moduleList: moduleList,
            rolepermission,
            messages: req.flash("info", ""),
            errors: req.flash("errors", ""),
        });
    } catch (error) {
        console.error("Error fetching roles:", error);
        req.flash("errors", "Failed to fetch roles.");
        return res.redirect("/some-error-page");
    }
};

const addOrUpdate = async (req, res) => {

    try {
        let message = "";

        if (req.body.updateId) {
            const updateAttribute = await models.roles.update(
                {
                    role: req.body.role,
                    sequence: req.body.sequence || null,
                    description: req.body.description,
                    status: "Yes",
                },
                { where: { id: req.body.updateId } }
            );

            message = updateAttribute > 0 ? "Successfully updated role" : "Failed to update role";
        } else {
            await models.roles.create({
                role: req.body.role,
                sequence: req.body.sequence || null,
                description: req.body.description,
                status: "Yes",
                createdBy: 1,
                createdAt: new Date(),
            });
            message = "Successfully created role";
        }

        req.flash("info", message);
        res.redirect("/admin/role/list");
    } catch (error) {
        console.error("Error in addOrUpdate:", error);
        req.flash("errors", "Something went wrong! Please try again.");
        res.redirect("back");
    }
};

const roleWisePermissionList = async (req, res) => {
    try {
        const { roleId } = req.params;

        if (!roleId) {
            return res.status(400).json({
                success: false,
                message: 'Role ID is required'
            });
        }
        
        const moduleList = await models.modules.findAll({
            where: { status: 'Yes' },
            order: [['sequence', 'ASC']],
            include: [
                {
                    model: models.permissionAttribute,
                    attributes: ['id', 'title']
                },
                {
                    model: models.roleHasPermissions,
                    where: { roleId },
                    required: false,
                    attributes: ['permissionId']
                }
            ]
        });

        const formattedData = moduleList.map(module => ({
            id: module.id,
            module_name: module.moduleName,
            sequence: module.sequence,
            status: module.status,
            permissions: module.permissionAttributes.map(attr => ({
                permissionId: attr.id,
                title: attr.title,
                assigned: module.roleHasPermissions.some(rp => rp.permissionId === attr.id)
            }))
        }));

        return res.json({ success: true, data: formattedData });
    } catch (error) {
        logger.error('Failed to fetch role permissions', { error });
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch permissions'
        });
    }
};

const createUpdatePermission = async (req, res) => {

    try {
        const { roleId } = req.params;
        const { permissions } = req.body;

        if (!roleId || !Array.isArray(permissions)) {
            return res.status(400).send({
                code: 400,
                message: "Invalid data. Please provide roleId and an array of permissions."
            });
        }

        // Remove existing permissions for the role
        await models.roleHasPermissions.destroy({ where: { roleId } });

        // Create new permissions
        const newPermissions = permissions.map(({ moduleId, permissionId }) => ({
            roleId,
            moduleId,
            permissionId,
            createdAt: new Date(),
            updatedAt: new Date(),
        }));

        await models.roleHasPermissions.bulkCreate(newPermissions);

        return res.status(201).send({
            code: 201,
            message: "Successfully assigned permissions",
            data: newPermissions
        });

    } catch (error) {
        console.error("Error in createUpdatePermission:", error);
        return res.status(500).send({
            code: 500,
            message: "Something went wrong. Please try again."
        });
    }
};

const updatePermission = async (req, res) => {
    const roleId = req.query?.roleId || 0;
    
    try {
        const { module_permissions } = req.body;

        if (!roleId || !module_permissions) {
            return res.redirect("/admin/role/list?roleId="+roleId);
        }

        let data = [];
        const extractModulePermission = (data) => {
            return data.split("-");
        }

        if (typeof(module_permissions) == "string"){
            const [moduleId, permissionId] = extractModulePermission(module_permissions);
            data = [{roleId, moduleId, permissionId}];
        } else {
            await Promise.all([
                module_permissions.map((element) => {
                    const [moduleId, permissionId] = extractModulePermission(element);
                    data.push({roleId, moduleId, permissionId})
                })
            ])
        }
        await models.roleHasPermissions.destroy({
            where: {
                roleId: {[Op.eq]: roleId}
            }
        });
        await models.roleHasPermissions.bulkCreate(data);

        return res.redirect("/admin/role/list?roleId="+roleId);

    } catch (error) {
        console.error('Error updating permission:', error);
        return res.redirect("/admin/role/list?roleId="+roleId);
    }
};

const getPermissionsByRole = async (req, res) => {

    try {
        const { roleId } = req.body; 

        if (!roleId) {
            return res.status(400).json({ message: "Role ID is required" });
        }
        
        const role = await models.roles.findByPk(roleId, {
            include: {
                model: models.modules,
                as: "modules",
                include: ["permissions"], // Assuming relation exists
            },
        });

        if (!role) {
            return res.status(404).json({ message: "Role not found" });
        }

        // Format the response
        const moduleList = role.modules.map((module) => ({
            moduleName: module.name,
            permissionAttributes: module.permissions.map((perm) => ({
                id: perm.id,
                title: perm.name,
            })),
        }));

        return res.status(200).json({ moduleList });
    } catch (error) {
        console.error("Error fetching permissions by role:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
};

module.exports = {
    roleList,
    addOrUpdate,
    createUpdatePermission,
    roleWisePermissionList,
    updatePermission,
    getPermissionsByRole
}

