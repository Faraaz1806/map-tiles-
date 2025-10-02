// cesium-integration.js - Pure satellite imagery viewer with high-quality providers

class CesiumManager {
    constructor(options = {}) {
        this.viewer = null;
        this.options = {
            defaultImageryProvider: 'esri_world_imagery',
            terrainProvider: 'default',
            enableLighting: false,
            showAtmosphere: true,
            ...options
        };
        this.imageryLayers = new Map(); // Store imagery layers
        this.currentProvider = null;
    }

    initialize(containerId) {
        try {
            console.log('🚀 Initializing Cesium satellite viewer...');
            
            // Check if Cesium is available
            if (typeof Cesium === 'undefined') {
                throw new Error('Cesium library not loaded');
            }
            
            // Set Cesium access token
            if (CONFIG && CONFIG.cesium && CONFIG.cesium.accessToken) {
                Cesium.Ion.defaultAccessToken = CONFIG.cesium.accessToken;
                console.log('✅ Cesium access token configured');
            } else {
                console.warn('⚠️ No Cesium access token - using free imagery');
            }
            
            // Create high-quality imagery provider
            const imageryProvider = this.createImageryProvider(this.options.defaultImageryProvider);
            
            // Initialize Cesium viewer with optimized settings for satellite imagery
            this.viewer = new Cesium.Viewer(containerId, {
                imageryProvider: imageryProvider,
                terrainProvider: Cesium.createWorldTerrain({
                    requestWaterMask: true,
                    requestVertexNormals: true
                }),
                baseLayerPicker: true,
                geocoder: true,
                homeButton: true,
                sceneModePicker: true,
                navigationHelpButton: false,
                fullscreenButton: true,
                timeline: false,
                animation: false,
                vrButton: false,
                creditContainer: 'credit-container'
            });

            // Optimize viewer for satellite imagery
            this.optimizeViewer();
            
            // Set initial view to India (good satellite coverage)
            this.setInitialView();

            // Setup controls and events
            this.setupControls();
            this.setupEventHandlers();

            console.log('✅ Cesium satellite viewer initialized successfully');
            return this.viewer;

        } catch (error) {
            console.error('❌ Failed to initialize Cesium viewer:', error);
            throw error;
        }
    }

    createImageryProvider(providerType) {
        console.log(`🛰️ Creating imagery provider: ${providerType}`);
        
        switch (providerType) {
            case 'esri_world_imagery':
                return new Cesium.ArcGisMapServerImageryProvider({
                    url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer',
                    enablePickFeatures: false,
                    maximumLevel: 19
                });
            
            case 'google_satellite':
                return new Cesium.UrlTemplateImageryProvider({
                    url: 'https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
                    maximumLevel: 20,
                    credit: 'Google Satellite'
                });
            
            case 'bing_aerial':
                return new Cesium.BingMapsImageryProvider({
                    url: 'https://dev.virtualearth.net',
                    key: 'YOUR_BING_MAPS_KEY', // Replace with actual key
                    mapStyle: Cesium.BingMapsStyle.AERIAL_WITH_LABELS,
                    maximumLevel: 19
                });
            
            case 'mapbox_satellite':
                return new Cesium.MapboxImageryProvider({
                    mapId: 'mapbox.satellite',
                    accessToken: 'YOUR_MAPBOX_TOKEN', // Replace with actual token
                    maximumLevel: 19
                });
            
            case 'osm':
                return new Cesium.OpenStreetMapImageryProvider({
                    url: 'https://a.tile.openstreetmap.org/',
                    maximumLevel: 18
                });
            
            default:
                // Default to ESRI World Imagery (free, high quality)
                return new Cesium.ArcGisMapServerImageryProvider({
                    url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer',
                    enablePickFeatures: false,
                    maximumLevel: 19
                });
        }
    }

    optimizeViewer() {
        const scene = this.viewer.scene;
        const globe = scene.globe;
        
        // Globe settings for better satellite imagery
        globe.enableLighting = this.options.enableLighting;
        globe.showGroundAtmosphere = this.options.showAtmosphere;
        globe.atmosphereLightIntensity = 10.0;
        globe.atmosphereRayleighCoefficient = new Cesium.Cartesian3(5.5e-6, 13.0e-6, 28.4e-6);
        globe.atmosphereMieCoefficient = new Cesium.Cartesian3(21e-6, 21e-6, 21e-6);
        
        // Scene optimization
        scene.fog.enabled = true;
        scene.fog.density = 0.0001;
        scene.fxaa = true;
        scene.postProcessStages.fxaa.enabled = true;
        
        // Camera settings
        scene.screenSpaceCameraController.maximumZoomDistance = 40000000;
        scene.screenSpaceCameraController.minimumZoomDistance = 1;
        
        console.log('🎯 Viewer optimized for satellite imagery');
    }

    setInitialView() {
        // Set view to a location with good satellite coverage
        this.viewer.camera.setView({
            destination: Cesium.Cartesian3.fromDegrees(77.5946, 12.9716, 15000), // Bangalore, India
            orientation: {
                heading: 0.0,
                pitch: -0.5, // Angled view for better perspective
                roll: 0.0
            }
        });
        console.log('📍 Initial view set to Bangalore, India');
    }

    setupControls() {
        // Add imagery provider switcher
        this.addImageryProviderSwitcher();
        
        // Add coordinates display
        this.addCoordinatesDisplay();
        
        // Add zoom level display
        this.addZoomDisplay();
    }

    addImageryProviderSwitcher() {
        const toolbar = document.createElement('div');
        toolbar.className = 'cesium-toolbar';
        toolbar.style.cssText = `
            position: absolute;
            top: 10px;
            left: 10px;
            background: rgba(42, 42, 42, 0.8);
            padding: 10px;
            border-radius: 5px;
            z-index: 1000;
        `;

        const providers = [
            { key: 'esri_world_imagery', name: '🛰️ ESRI Satellite' },
            { key: 'google_satellite', name: '🌍 Google Satellite' },
            { key: 'osm', name: '🗺️ OpenStreetMap' }
        ];

        providers.forEach(provider => {
            const button = document.createElement('button');
            button.textContent = provider.name;
            button.style.cssText = `
                display: block;
                margin: 5px 0;
                padding: 8px 12px;
                background: #48b;
                color: white;
                border: none;
                border-radius: 3px;
                cursor: pointer;
                font-size: 12px;
            `;
            
            button.onclick = () => this.switchImageryProvider(provider.key);
            toolbar.appendChild(button);
        });

        document.body.appendChild(toolbar);
    }

    addCoordinatesDisplay() {
        const coordsDiv = document.createElement('div');
        coordsDiv.id = 'coordinates-display';
        coordsDiv.style.cssText = `
            position: absolute;
            bottom: 10px;
            left: 10px;
            background: rgba(42, 42, 42, 0.8);
            color: white;
            padding: 8px 12px;
            border-radius: 3px;
            font-family: monospace;
            font-size: 12px;
            z-index: 1000;
        `;
        document.body.appendChild(coordsDiv);

        // Update coordinates on mouse move
        this.viewer.cesiumWidget.canvas.addEventListener('mousemove', (event) => {
            const pickedPosition = this.viewer.camera.pickEllipsoid(
                new Cesium.Cartesian2(event.clientX, event.clientY),
                this.viewer.scene.globe.ellipsoid
            );

            if (pickedPosition) {
                const cartographic = Cesium.Cartographic.fromCartesian(pickedPosition);
                const longitude = Cesium.Math.toDegrees(cartographic.longitude).toFixed(6);
                const latitude = Cesium.Math.toDegrees(cartographic.latitude).toFixed(6);
                coordsDiv.textContent = `Lat: ${latitude}°, Lon: ${longitude}°`;
            }
        });
    }

    addZoomDisplay() {
        const zoomDiv = document.createElement('div');
        zoomDiv.id = 'zoom-display';
        zoomDiv.style.cssText = `
            position: absolute;
            bottom: 10px;
            right: 10px;
            background: rgba(42, 42, 42, 0.8);
            color: white;
            padding: 8px 12px;
            border-radius: 3px;
            font-family: monospace;
            font-size: 12px;
            z-index: 1000;
        `;
        document.body.appendChild(zoomDiv);

        // Update zoom level
        const updateZoom = () => {
            const height = Math.round(this.viewer.camera.positionCartographic.height);
            zoomDiv.textContent = `Altitude: ${height.toLocaleString()}m`;
        };

        this.viewer.camera.changed.addEventListener(updateZoom);
        updateZoom(); // Initial update
    }

    switchImageryProvider(providerType) {
        try {
            console.log(`🔄 Switching to imagery provider: ${providerType}`);
            
            const newProvider = this.createImageryProvider(providerType);
            
            // Remove current base layer
            if (this.viewer.imageryLayers.length > 0) {
                this.viewer.imageryLayers.removeAll();
            }
            
            // Add new provider
            this.viewer.imageryLayers.addImageryProvider(newProvider);
            this.currentProvider = providerType;
            
            console.log(`✅ Switched to ${providerType}`);
        } catch (error) {
            console.error(`❌ Failed to switch imagery provider:`, error);
        }
    }

    setupEventHandlers() {
        // Camera change events
        this.viewer.camera.changed.addEventListener(() => {
            this.onCameraChanged();
        });

        // Terrain loading events
        this.viewer.scene.globe.tileLoadProgressEvent.addEventListener((queueLength) => {
            this.onTileLoadProgress(queueLength);
        });

        // Click events for info
        this.viewer.cesiumWidget.canvas.addEventListener('click', (event) => {
            this.onMapClick(event);
        });
    }

    onCameraChanged() {
        const cameraPosition = this.viewer.camera.position;
        const cartographic = Cesium.Cartographic.fromCartesian(cameraPosition);
        
        const data = {
            longitude: Cesium.Math.toDegrees(cartographic.longitude),
            latitude: Cesium.Math.toDegrees(cartographic.latitude),
            height: cartographic.height
        };

        // Emit custom event
        this.emit('cameraChanged', data);
    }

    onTileLoadProgress(queueLength) {
        // Show/hide loading indicator
        if (queueLength > 0) {
            this.showLoadingIndicator();
        } else {
            this.hideLoadingIndicator();
        }
    }

    onMapClick(event) {
        const pickedPosition = this.viewer.camera.pickEllipsoid(
            new Cesium.Cartesian2(event.clientX, event.clientY),
            this.viewer.scene.globe.ellipsoid
        );

        if (pickedPosition) {
            const cartographic = Cesium.Cartographic.fromCartesian(pickedPosition);
            const clickData = {
                longitude: Cesium.Math.toDegrees(cartographic.longitude),
                latitude: Cesium.Math.toDegrees(cartographic.latitude)
            };
            
            this.emit('mapClick', clickData);
            console.log('📍 Clicked at:', clickData);
        }
    }

    showLoadingIndicator() {
        if (!document.getElementById('loading-indicator')) {
            const loader = document.createElement('div');
            loader.id = 'loading-indicator';
            loader.style.cssText = `
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: rgba(0, 0, 0, 0.8);
                color: white;
                padding: 20px;
                border-radius: 5px;
                z-index: 2000;
                font-family: Arial, sans-serif;
            `;
            loader.textContent = '🛰️ Loading satellite imagery...';
            document.body.appendChild(loader);
        }
    }

    hideLoadingIndicator() {
        const loader = document.getElementById('loading-indicator');
        if (loader) {
            loader.remove();
        }
    }

    // Utility methods
    flyTo(longitude, latitude, height = 15000) {
        this.viewer.camera.flyTo({
            destination: Cesium.Cartesian3.fromDegrees(longitude, latitude, height),
            duration: 2.0
        });
    }

    getCurrentExtent() {
        const scene = this.viewer.scene;
        const camera = scene.camera;
        const canvas = scene.canvas;
        
        const corners = [
            camera.pickEllipsoid(new Cesium.Cartesian2(0, 0), scene.globe.ellipsoid),
            camera.pickEllipsoid(new Cesium.Cartesian2(canvas.width, 0), scene.globe.ellipsoid),
            camera.pickEllipsoid(new Cesium.Cartesian2(canvas.width, canvas.height), scene.globe.ellipsoid),
            camera.pickEllipsoid(new Cesium.Cartesian2(0, canvas.height), scene.globe.ellipsoid)
        ];

        const cartographics = corners
            .filter(corner => corner !== undefined)
            .map(corner => Cesium.Cartographic.fromCartesian(corner))
            .map(cartographic => ({
                longitude: Cesium.Math.toDegrees(cartographic.longitude),
                latitude: Cesium.Math.toDegrees(cartographic.latitude)
            }));

        if (cartographics.length === 0) return null;

        return {
            west: Math.min(...cartographics.map(c => c.longitude)),
            east: Math.max(...cartographics.map(c => c.longitude)),
            south: Math.min(...cartographics.map(c => c.latitude)),
            north: Math.max(...cartographics.map(c => c.latitude))
        };
    }

    // Event handling
    emit(event, data) {
        const customEvent = new CustomEvent(`cesium:${event}`, { detail: data });
        document.dispatchEvent(customEvent);
    }

    // Cleanup
    destroy() {
        if (this.viewer) {
            this.viewer.destroy();
            this.viewer = null;
        }
        this.imageryLayers.clear();
        console.log(' CesiumManager destroyed');
    }
}

// Export to global scope
window.CesiumManager = CesiumManager;
