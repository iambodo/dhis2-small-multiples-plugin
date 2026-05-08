/** @type {import('@dhis2/cli-app-scripts').D2Config} */
module.exports = {
    type: 'app',
    name: 'dhis2-small-multiples',
    title: 'DHIS2 Small Multiples',

    entryPoints: {
        plugin: './src/Plugin.jsx',
    },

    pluginType: 'DASHBOARD',

    dataStoreNamespace: 'small-multiples',
}
