// Copyright (c) 2018 Cisco and/or its affiliates.
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.
//  __   __  ___        ___
// |__) /  \  |  |__/ |  |
// |__) \__/  |  |  \ |  |

// This is the main file for the template bot.

// Load process.env values from .env file
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "1";
require('dotenv').config();

if (!process.env.WEBEX_ACCESS_TOKEN) {
    console.log( '\n-->Token missing: please provide a valid Webex Teams user or bot access token in .env or via WEBEX_ACCESS_TOKEN environment variable');
    process.exit(1);
}

// Read public URL from env, 
// if not specified, try to infer it from public cloud platforms environments
var public_url = process.env.PUBLIC_URL;

if (!public_url) {
    // Heroku hosting: available if dyno metadata are enabled, https://devcenter.heroku.com/articles/dyno-metadata
    if (process.env.HEROKU_APP_NAME) {
        public_url = 'https://' + process.env.HEROKU_APP_NAME + '.herokuapp.com';
    }

    // Glitch hosting
    if (process.env.PROJECT_DOMAIN) {
        public_url = 'https://' + process.env.PROJECT_DOMAIN + '.glitch.me';
    }
}

var storage;

if (process.env.REDIS_URL) {

    const redis = require('redis');
    const { RedisDbStorage } = require('botbuilder-storage-redis');

    // Initialize redis client
    const redisClient = redis.createClient(process.env.REDIS_URL, { prefix: 'bot-storage:' });
    storage = new RedisDbStorage(redisClient, 3600); // Keep redis data for 3600 seconds
}

if (process.env.MONGO_URI) {

    const { MongoDbStorage } = require('botbuilder-storage-mongodb');

    storage = new MongoDbStorage({ url: process.env.MONGO_URI })
}

// Create Webex Adapter
const { v4: uuidv4 } = require('uuid');
const { WebexAdapter } = require('botbuilder-adapter-webex');

const useWebsockets = process.env.WEBSOCKET_EVENTS === 'True';

// If PUBLIC_URL not configured and not using websockets, we have a problem
// If using websockets, don't supply a secret or Botkit will try/fail to
//   validate non-existent secret field for incoming events
const adapter = new WebexAdapter({
    access_token: process.env.WEBEX_ACCESS_TOKEN,
    public_address: public_url || 'https://localhost',
    secret: useWebsockets ? null : uuidv4(),
    enable_webhooks: !useWebsockets // Disable webhook registration when using websockets
});

const { Botkit } = require('botkit');

const controller = new Botkit({
    webhook_uri: '/api/messages',
    adapter: adapter,
    storage
});

// Create Botkit controller

if (process.env.CMS_URI) {
    const { BotkitCMSHelper } = require('botkit-plugin-cms');
    controller.usePlugin(new BotkitCMSHelper({
        uri: process.env.CMS_URI,
        token: process.env.CMS_TOKEN
    }));
};

// Once the bot has booted up its internal services, you can use them to do stuff.
const path = require('path');

// Express response stub to supply to processWebsocketActivity
// Luckily, the Webex adapter doesn't do anything meaningful with it
class responseStub {
    status(){}
    end(){}
}

function processWebsocketActivity( event ) {
    // Express request stub to fool the Activity processor
    let requestStub = {};
    // Event details are expected in a 'body' property
    requestStub.body = event;

    // Hand the event off to the Botkit activity processor
    controller.adapter.processActivity( requestStub, new responseStub, controller.handleTurn.bind( controller ) )
        .catch( ( err ) => {
            console.error( '❌ Erro ao processar evento WebSocket:', err );
            console.error( '❌ Evento que causou o erro:', JSON.stringify( event, null, 2 ) );
        });
}

controller.ready( async () => {
    // load developer-created custom feature modules
    controller.loadModules(path.join(__dirname, 'features'));

    if ( !public_url && !useWebsockets ) {
        console.log( '\n-->No inbound event channel available. Please configure PUBLIC_URL or set WEBSOCKET_EVENTS=True' );
        process.exit( 1 );
    }

    if ( public_url ) {
        // Make the app public_url available to feature modules, for use in adaptive card content links
        controller.public_url = public_url;
    }

    if ( useWebsockets ) {
        try {
            await controller.adapter._api.memberships.listen();
            controller.adapter._api.memberships.on( 'created', ( event ) => processWebsocketActivity( event ) );
            controller.adapter._api.memberships.on( 'updated', ( event ) => processWebsocketActivity( event ) );
            controller.adapter._api.memberships.on( 'deleted', ( event ) => processWebsocketActivity( event ) );

            await controller.adapter._api.messages.listen();
            controller.adapter._api.messages.on('created', ( event ) => processWebsocketActivity( event ) );
            controller.adapter._api.messages.on('deleted', ( event ) => processWebsocketActivity( event ) );

            await controller.adapter._api.attachmentActions.listen();
            controller.adapter._api.attachmentActions.on('created', ( event ) => {
                console.log('📩 attachmentActions event recebido:', JSON.stringify( event?.data?.id || event?.id || 'sem-id' ));
                processWebsocketActivity( event );
            });

            // Remove unnecessary auto-created webhook subscription
            await controller.adapter.resetWebhookSubscriptions();

            console.log( 'Bot online! Using websockets for incoming messages/events');
        } catch (error) {
            console.error('Failed to setup websockets:', error.message);
            process.exit(1);
        }
    }
    else {
        // Register attachmentActions webhook
        controller.adapter.registerAdaptiveCardWebhookSubscription( controller.getConfig( 'webhook_uri' ) );
        console.log('Bot online! Using webhooks at:', public_url);
    }
});

if (public_url) {
    controller.publicFolder('/www', __dirname + '/www');

    controller.webserver.get('/', (req, res) => {
        res.send(JSON.stringify(controller.botCommons, null, 4));
    });

    console.log('Health check available at: ' + public_url);
}

controller.commandHelp = [];

controller.checkAddMention = function (roomType, command) {

    var botName = adapter.identity.displayName;

    if (roomType === 'group') {

        return `\`@${botName} ${command}\``
    }

    return `\`${command}\``
}
