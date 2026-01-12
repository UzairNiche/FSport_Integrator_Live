"use strict";
module.exports = (sequelize, DataTypes) => {
  var storeProduct = sequelize.define(
    "storeProduct",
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
      entityId: {
        type: DataTypes.STRING,
        validate: {
          notEmpty: {
            msg: "This is a required field.",
          },
        },
      },
      nicheproductId: {
        type: DataTypes.STRING,
      },
      nuorderproductId: {
        type: DataTypes.STRING,
      },
      productName: {
        type: DataTypes.STRING,
      },
      code: {
        type: DataTypes.STRING,
      },
      style_code: {
        type: DataTypes.STRING,
      },
      color: {
        type: DataTypes.STRING,
      },
      status: {
        type: DataTypes.BOOLEAN,
      },
      productStyleFeed: {
        type: DataTypes.STRING,
        get: function() {
					return JSON.parse(this.getDataValue('productStyleFeed'));
				},
				set: function(value) {
					return this.setDataValue('productStyleFeed', JSON.stringify(value));
				},
      }
    },
    {
      tableName: "store_products",
    }
  );
  storeProduct.associate = function (models) {
    storeProduct.belongsTo(models.store);
    models.store.hasMany(storeProduct);
  };

  return storeProduct;
};
