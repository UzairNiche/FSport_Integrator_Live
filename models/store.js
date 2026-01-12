"use strict";
const Sequelize = require("sequelize");
const Op = Sequelize.Op;
module.exports = (sequelize, DataTypes) => {
    var Model = sequelize.define(
        "store", {
            id: {
                type: DataTypes.INTEGER,
                autoIncrement: true,
                primaryKey: true,
            },
            name: {
                type: DataTypes.STRING,
                unique: true,
                validate: {
                    notEmpty: {
                        msg: "This is a required field.",
                    },
                    isUnique: function(value, next) {
                        var self = this;
                        Model.findOne({
                            where: {
                                name: value,
                                id: { $ne: self.id },
                            },
                            logging: true,
                        }).then(function(result) {
                            if (result === null) {
                                return next();
                            } else {
                                return next(" Name already use");
                            }
                        });
                    },
                },
            },

            url: {
                type: DataTypes.STRING,
                validate: {
                    notEmpty: {
                        msg: "This is a required field.",
                    },
                },
            },
            productAutoSync: {
                type: DataTypes.STRING,
            },
            productSyncTime: {
                type: DataTypes.STRING,
                validate: {
                    isCheck(value, next) {
                        if (this.productAutoSync && value == "") {
                            return next("This is a required field.");
                        }
                        return next();
                    },
                },
            },
            productSyncUnit: {
                type: DataTypes.STRING,
            },
            orderAutoSync: {
                type: DataTypes.STRING,
            },
            orderSyncTime: {
                type: DataTypes.STRING,
                validate: {
                    isCheck(value, next) {
                        if (this.productAutoSync && value == "") {
                            return next("This is a required field.");
                        }
                        return next();
                    },
                },
            },
            orderSyncUnit: {
                type: DataTypes.STRING,
            },

            customerAutoSync: {
                type: DataTypes.STRING,
            },
            customerSyncTime: {
                type: DataTypes.STRING,
                validate: {
                    isCheck(value, next) {
                        if (this.productAutoSync && value == "") {
                            return next("This is a required field.");
                        }
                        return next();
                    },
                },
            },
            customerSyncUnit: {
                type: DataTypes.STRING,
            },
            lastProductUpdate: {
                type: DataTypes.DATE,
            },
            lastOrderUpdate: {
                type: DataTypes.DATE,
            },
            lastCustomerUpdate: {
                type: DataTypes.DATE,
            },
            consumer_key: {
                type: DataTypes.STRING,
                validate: {
                    notEmpty: {
                        msg: "This is a required field.",
                    },
                },
            },
            consumer_secret_key: {
                type: DataTypes.STRING,
                validate: {
                    notEmpty: {
                        msg: "This is a required field.",
                    },
                },
            },
            token: {
                type: DataTypes.STRING,
                validate: {
                    notEmpty: {
                        msg: "This is a required field.",
                    },
                },
            },
            token_secret: {
                type: DataTypes.STRING,
                validate: {
                    notEmpty: {
                        msg: "This is a required field.",
                    },
                },
            },
            orderSyncStart: {
                type: DataTypes.INTEGER,
            },
            productSyncStart: {
                type: DataTypes.INTEGER,
            },
            customerSyncStart: {
                type: DataTypes.INTEGER,
            },
        }, {
            tableName: "stores",
        }
    );
    return Model;
};