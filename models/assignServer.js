"use strict";

module.exports = (sequelize, DataTypes) => {
  var assignServer = sequelize.define(
    "assignserver",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      store_id: {
        type: DataTypes.INTEGER,
        validate: {
          notEmpty: {
            msg: "This is a required field.",
          },
        },
      },
      niche_server_id: {
        type: DataTypes.INTEGER,
        validate: {
          notEmpty: {
            msg: "This is a required field.",
          },
        },
      },
	  
    },
    {
      tableName: "assign_servers",
      underscored: true,
    }
  );
  assignServer.associate = function (models) {
    assignServer.belongsTo(models.store);
    models.store.hasMany(assignServer);
    assignServer.belongsTo(models.server, {
      foreignKey: "niche_server_id",
    });
  };
  return assignServer;
};
