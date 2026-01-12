const crypto = require("crypto");
const axios = require("axios");
const models = require("../models");
const moment = require("moment");
class NuOrder {
  async init(storeId) {
    const data = await models.store.findOne({
      where: {
        id: storeId,
      },
    });

    if (data) {
      this.consumer_key = data.consumer_key;
      this.consumer_secret_key = data.consumer_secret_key;
      this.token = data.token;
      this.token_secret = data.token_secret;
      this.version = "1.0";
      this.algorithm = "HMAC-SHA1";
      this.domain = data.url;
    } else {
      throw "Invalid store token";
    }
  }

  getAuthorizationHeader(options) {
    var timestamp = Math.floor(+new Date() / 1000);
    var nonce = this.generateNonce();

    var headers =
      'OAuth oauth_consumer_key="' +
      this.consumer_key +
      '",' +
      'oauth_timestamp="' +
      timestamp +
      '",' +
      'oauth_nonce="' +
      nonce +
      '",' +
      'oauth_version="' +
      this.version +
      '",' +
      'oauth_signature_method="' +
      this.algorithm +
      '",' +
      'oauth_token="' +
      this.token +
      '",' +
      'oauth_signature="' +
      this.createSignature(options, timestamp, nonce) +
      '"';

    if (options.callback) {
      headers = `${headers},oauth_callback="${options.callback}",application_name="${options.application_name}"`;
    }

    if (options.verifier) {
      headers = `${headers},oauth_verifier="${options.verifier}"`;
    }
    return headers;
  }

  createSignature(options, timestamp, nonce) {
    var string =
      options.method.toUpperCase() +
      encodeURI(options.url) +
      "?oauth_consumer_key=" +
      this.consumer_key +
      "&" +
      "oauth_token=" +
      this.token +
      "&" +
      "oauth_timestamp=" +
      timestamp +
      "&" +
      "oauth_nonce=" +
      nonce +
      "&" +
      "oauth_version=" +
      this.version +
      "&" +
      "oauth_signature_method=" +
      this.algorithm;

    if (options.callback) {
      string = `${string}&oauth_callback=${options.callback}`;
    }

    if (options.verifier) {
      string = `${string}&oauth_verifier=${options.verifier}`;
    }

    return this.generateSignature(
      this.consumer_secret_key + "&" + this.token_secret,
      string
    );
  }

  generateNonce() {
    var keylist =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    var nonce = "";

    for (var i = 0; i < 16; i++) {
      nonce = nonce + keylist[Math.floor(Math.random() * keylist.length)];
    }

    return nonce;
  }

  generateSignature(key, text) {
    return crypto.createHmac("sha1", key).update(text).digest("hex");
  }

  request(opts) {
    const url = opts.url;
    const method = opts.method ? opts.method : "GET";
    const data = opts.data ? opts.data : "";
    const options = Object.assign(
      {
        url: `https://${this.domain}${url}`,
        method,
        headers: {
          "Content-Type": "application/json",
        },
        json: true,
      }
      // data,
    );

    if (data && data != "") {
      options.data = data;
    }
    //return false;
    options.headers.Authorization = this.getAuthorizationHeader(options);

    return axios(options);
  }

  requestProductsFeed(url, styleCode) {
    var body = {};
    var method = "GET";
    const options = Object.assign(
      {
        url: `${url}/ProductFeed?styleCode=${styleCode}`,
        method,
        headers: {
          "Content-Type": "text/xml",
        },
        json: true,
      },
      body
    );
    if (body) {
      options.body = body;
    }
    return axios(options);
  }

  requestProductUpdates(url, label) {
    var currentDate = moment().format("YYYY-MM-DD");
    var body = {};
    var method = "GET";
    const options = Object.assign(
      {
        url: `${url}/StyleFeedJoorWithLabelCriteria?label=${label}&datetime=${currentDate}`,
        method,
        headers: {
          "Content-Type": "text/xml",
        },
        json: true,
      },
      body
    );
    if (body) {
      options.body = body;
    }
    return axios(options);
  }

  requestProducts(url, label) {
    var body = {};
    var method = "GET";
    const options = Object.assign(
      {
        url: `${url}/StyleFeedJoorWithLabelCriteria?label=${label}`,
        method,
        headers: {
          "Content-Type": "text/xml",
        },
        json: true,
      },
      body
    );
    if (body) {
      options.body = body;
    }

    return axios(options);
  }
}

module.exports = NuOrder;
