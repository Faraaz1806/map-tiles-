// Satellite imagery providers for different services
class SatelliteProviders {
    constructor() {
        this.apiBaseUrl = 'http://localhost:5000/api';
    }

    // Google Earth Engine provider via Python backend
    async getGEETiles(collection, options = {}) {
        try {
            const params = new URLSearchParams({
                start_date: options.startDate || '2023-01-01',
                end_date: options.endDate || '2024-01-01',
                cloud_cover: options.cloudCover || 20
            });

            const response = await fetch(`${this.apiBaseUrl}/satellite-tiles/${collection}?${params}`);
            const data = await response.json();
            
            if (data.success) {
                return new Cesium.UrlTemplateImageryProvider({
                    url: data.tile_url,
                    credit: `Google Earth Engine - ${collection.toUpperCase()}`
                });
            } else {
                throw new Error(data.error);
            }
        } catch (error) {
            console.error('Error loading GEE tiles:', error);
            return null;
        }
    }

    // High resolution tiles from backend
    async getHighResolutionTiles(lon, lat, zoom = 15) {
        try {
            const params = new URLSearchParams({ lon, lat, zoom });
            const response = await fetch(`${this.apiBaseUrl}/high-resolution-tiles?${params}`);
            const data = await response.json();
            
            if (data.success) {
                return new Cesium.UrlTemplateImageryProvider({
                    url: data.tile_url,
                    credit: 'High Resolution Satellite - Google Earth Engine'
                });
            } else {
                throw new Error(data.error);
            }
        } catch (error) {
            console.error('Error loading high-res tiles:', error);
            return null;
        }
    }

    // NDVI Analysis tiles
    async getNDVITiles(lon, lat) {
        try {
            const params = new URLSearchParams({ lon, lat });
            const response = await fetch(`${this.apiBaseUrl}/ndvi-analysis?${params}`);
            const data = await response.json();
            
            if (data.success) {
                return new Cesium.UrlTemplateImageryProvider({
                    url: data.tile_url,
                    credit: 'NDVI Analysis - Sentinel-2'
                });
            } else {
                throw new Error(data.error);
            }
        } catch (error) {
            console.error('Error loading NDVI tiles:', error);
            return null;
        }
    }

    // Bing Maps Aerial (high quality)
    getBingAerial() {
        return new Cesium.BingMapsImageryProvider({
            url: 'https://dev.virtualearth.net',
            key: 'YOUR_BING_MAPS_KEY', // Add your Bing Maps key
            mapStyle: Cesium.BingMapsStyle.AERIAL_WITH_LABELS_ON_DEMAND
        });
    }

    // Mapbox Satellite
    getMapboxSatellite() {
        if (!CONFIG.MAPBOX_TOKEN || CONFIG.MAPBOX_TOKEN === 'YOUR_MAPBOX_TOKEN_HERE') {
            console.warn('Mapbox token not configured');
            return null;
        }
        
        return new Cesium.UrlTemplateImageryProvider({
            url: `https://api.mapbox.com/v4/mapbox.satellite/{z}/{x}/{y}@2x.jpg90?access_token=${CONFIG.MAPBOX_TOKEN}`,
            credit: 'Mapbox Satellite'
        });
    }

    // ESRI World Imagery
    getESRIWorldImagery() {
        return new Cesium.ArcGisMapServerImageryProvider({
            url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer',
            enablePickFeatures: false
        });
    }

    // OpenStreetMap as reliable fallback
    getOpenStreetMap() {
        return new Cesium.OpenStreetMapImageryProvider({
            url: 'https://a.tile.openstreetmap.org/'
        });
    }

    // NASA Blue Marble (reliable fallback)
    getNASABlueMarble() {
        return new Cesium.IonImageryProvider({ assetId: 3845 });
    }

    // Custom tile provider with quality options
    getCustomTileProvider(baseUrl, options = {}) {
        const tileSize = CONFIG.TILE_SIZES[options.quality] || 512;
        
        return new Cesium.UrlTemplateImageryProvider({
            url: baseUrl,
            tileWidth: tileSize,
            tileHeight: tileSize,
            maximumLevel: options.maxZoom || 18,
            credit: options.credit || 'Custom Satellite Provider'
        });
    }

    // Get all available collections from backend
    async getAvailableCollections() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/available-collections`);
            const data = await response.json();
            return data.collections;
        } catch (error) {
            console.error('Error fetching collections:', error);
            return [];
        }
    }

    // Test backend connection
    async testBackendConnection() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/`);
            const data = await response.json();
            return data.earth_engine === 'connected';
        } catch (error) {
            console.error('Backend connection failed:', error);
            return false;
        }
    }
}

// Initialize provider
const satelliteProviders = new SatelliteProviders();