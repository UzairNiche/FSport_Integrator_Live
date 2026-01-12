"use strict";
module.exports = (sequelize, DataTypes) => {
  var storeLabel = sequelize.define(
    "storeLabel",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      storeId: {
        type: DataTypes.INTEGER,
        validate: {
          notEmpty: {
            msg: "This is a required field.",
          },
        },
      },
      label: {
        type: DataTypes.STRING,
        validate: {
          notEmpty: {
            msg: "This is a required field.",
          },
        },
      },
      status: {
        type: DataTypes.INTEGER,
      },
    },
    {
      tableName: "store_labels",
    }
  );

  storeLabel.associate = function (models) {
    storeLabel.belongsTo(models.store);
    models.store.hasMany(storeLabel);
  };

  return storeLabel;
};
