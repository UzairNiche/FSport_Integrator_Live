"use strict";
module.exports = (sequelize, DataTypes) => {
  var productConfiguration = sequelize.define(
    "productConfiguration",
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
      productConfig: {
        type: DataTypes.INTEGER,
        validate: {
          notEmpty: {
            msg: "This is a required field.",
          },
        },
      },
      description: {
        type: DataTypes.INTEGER,
        validate: {
          notEmpty: {
            msg: "This is a required field.",
          },
        },
      },
      image: {
        type: DataTypes.INTEGER,
        validate: {
          notEmpty: {
            msg: "This is a required field.",
          },
        },
      },
      stock: {
        type: DataTypes.INTEGER,
        validate: {
          notEmpty: {
            msg: "This is a required field.",
          },
        },
      },
      active: {
        type: DataTypes.INTEGER,
        validate: {
          notEmpty: {
            msg: "This is a required field.",
          },
        },
      },
      colorStatus: {
        type: DataTypes.INTEGER,
        validate: {
          notEmpty: {
            msg: "This is a required field.",
          },
        },
      },
      wholesalePrice: {
        type: DataTypes.INTEGER,
        validate: {
          notEmpty: {
            msg: "This is a required field.",
          },
        },
      },
      retailPrice: {
        type: DataTypes.INTEGER,
        validate: {
          notEmpty: {
            msg: "This is a required field.",
          },
        },
      },
    },
    {
      tableName: "product_configurations",
    }
  );

  productConfiguration.associate = function (models) {
    productConfiguration.belongsTo(models.store);
    models.store.hasOne(productConfiguration);
  };

  return productConfiguration;
};
