// Main application entry point for pure satellite imagery viewer
class SatelliteMapApp {
    constructor() {
        this.cesiumManager = null;
        this.viewer = null;
        this.init();
    }

    async init() {
        try {
            console.log('🚀 Initializing Satellite Map Application...');
            
            // Initialize CesiumManager for high-quality satellite imagery
            this.cesiumManager = new CesiumManager({
                defaultImageryProvider: 'esri_world_imagery',
                enableLighting: false,
                showAtmosphere: true
            });
            
            // Initialize the viewer
            this.viewer = this.cesiumManager.initialize('cesiumContainer');
            
            // Setup additional controls and UI
            this.setupSatelliteControls();
            
            // Test backend connection (optional)
            await this.testBackendConnection();
            
            console.log('✅ Satellite Map Application initialized successfully!');
            
        } catch (error) {
            console.error('❌ Error initializing satellite application:', error);
            this.showError('Failed to initialize satellite map: ' + error.message);
        }
    }

    initializeViewer() {
        this.viewer = new Cesium.Viewer('cesiumContainer', {
            imageryProvider: new Cesium.OpenStreetMapImageryProvider({
                url: 'https://a.tile.openstreetmap.org/'
            }),
            baseLayerPicker: false,
            geocoder: true,
            homeButton: true,
            sceneModePicker: true,
            navigationHelpButton: false,
            animation: false,
            timeline: false,
            fullscreenButton: true,
            vrButton: false
        });

        // Disable default double-click behavior
        this.viewer.cesiumWidget.screenSpaceEventHandler.removeInputAction(
            Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK
        );

        // Add click handler for coordinates
        this.setupClickHandler();
        
        // Optimize performance
        this.optimizePerformance();
    }

    setupClickHandler() {
        this.viewer.screenSpaceEventHandler.setInputAction((event) => {
            const pickedPosition = this.viewer.camera.pickEllipsoid(
                event.position,
                this.viewer.scene.globe.ellipsoid
            );
            
            if (pickedPosition) {
                const cartographic = Cesium.Cartographic.fromCartesian(pickedPosition);
                const longitude = Cesium.Math.toDegrees(cartographic.longitude);
                const latitude = Cesium.Math.toDegrees(cartographic.latitude);
                
                console.log(`Clicked at: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
                
                // Show coordinates in UI
                this.showCoordinates(latitude, longitude);
            }
        }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
    }

    optimizePerformance() {
        // Disable request render mode for now to ensure tiles load
        // this.viewer.scene.requestRenderMode = true;
        // this.viewer.scene.maximumRenderTimeChange = Infinity;
        
        // Basic optimizations only
        this.viewer.scene.globe.tileCacheSize = 100;
        this.viewer.scene.globe.preloadSiblings = true;
        this.viewer.scene.globe.preloadAncestors = true;
    }

    setDefaultView() {
        this.viewer.camera.setView({
            destination: Cesium.Cartesian3.fromDegrees(
                77.2090,  // Delhi longitude
                28.6139,  // Delhi latitude
                1000000   // Height
            )
        });
    }

    async loadDefaultImagery() {
        try {
            // Try multiple providers as fallback
            let provider = null;
            
            try {
                // First try ESRI World Imagery
                provider = satelliteProviders.getESRIWorldImagery();
            } catch (error) {
                console.log('ESRI provider failed, trying OpenStreetMap...');
                
                // Fallback to OpenStreetMap
                provider = new Cesium.OpenStreetMapImageryProvider({
                    url: 'https://a.tile.openstreetmap.org/'
                });
            }
            
            if (provider) {
                this.viewer.imageryLayers.addImageryProvider(provider);
                console.log('Default imagery loaded successfully');
            } else {
                // Last resort - use Cesium's default imagery
                console.log('Using Cesium default imagery');
            }
        } catch (error) {
            console.error('Error loading default imagery:', error);
            // Enable Cesium's default imagery as absolute fallback
            this.viewer.imageryLayers.addImageryProvider(
                new Cesium.TileMapServiceImageryProvider({
                    url: Cesium.buildModuleUrl('Assets/Textures/NaturalEarthII')
                })
            );
        }
    }

    async testBackendConnection() {
        const isConnected = await satelliteProviders.testBackendConnection();
        const status = document.createElement('div');
        status.className = 'backend-status';
        status.innerHTML = `
            <strong>Backend Status:</strong> 
            <span style="color: ${isConnected ? '#4CAF50' : '#f44336'}">
                ${isConnected ? 'Connected' : 'Disconnected'}
            </span>
        `;
        status.style.cssText = `
            position: absolute;
            bottom: 60px;
            left: 20px;
            background: rgba(42, 42, 42, 0.9);
            color: white;
            padding: 10px;
            border-radius: 5px;
            font-size: 12px;
            backdrop-filter: blur(10px);
        `;
        document.body.appendChild(status);

        if (!isConnected) {
            this.showError('Python backend not running. Some features may not work.');
        }
    }

    setupAdditionalControls() {
        // Add NDVI button to control panel
        const controlPanel = document.getElementById('controlPanel');
        const ndviButton = document.createElement('button');
        ndviButton.textContent = 'Add NDVI Layer';
        ndviButton.style.cssText = `
            width: 100%;
            padding: 10px;
            margin-top: 10px;
            border: none;
            border-radius: 5px;
            background: linear-gradient(45deg, #4CAF50, #45a049);
            color: white;
            cursor: pointer;
            font-size: 12px;
            font-weight: bold;
        `;
        ndviButton.addEventListener('click', () => {
            this.mapControls.addNDVILayer();
        });
        controlPanel.appendChild(ndviButton);

        // Add layer opacity control
        this.addOpacityControl();
        
        // Add coordinates display
        this.addCoordinatesDisplay();
    }

    addOpacityControl() {
        const controlPanel = document.getElementById('controlPanel');
        const opacityGroup = document.createElement('div');
        opacityGroup.className = 'control-group';
        opacityGroup.innerHTML = `
            <label>Layer Opacity:</label>
            <input type="range" id="opacitySlider" min="0" max="1" step="0.1" value="1" 
                   style="width: 100%; margin-top: 5px;">
        `;
        controlPanel.appendChild(opacityGroup);

        document.getElementById('opacitySlider').addEventListener('input', (e) => {
            const opacity = parseFloat(e.target.value);
            if (this.viewer.imageryLayers.length > 0) {
                this.viewer.imageryLayers.get(0).alpha = opacity;
            }
        });
    }

    addCoordinatesDisplay() {
        this.coordsDisplay = document.createElement('div');
        this.coordsDisplay.style.cssText = `
            position: absolute;
            bottom: 20px;
            left: 20px;
            background: rgba(42, 42, 42, 0.9);
            color: white;
            padding: 10px;
            border-radius: 5px;
            font-size: 12px;
            backdrop-filter: blur(10px);
            display: none;
        `;
        document.body.appendChild(this.coordsDisplay);
    }

    showCoordinates(lat, lon) {
        this.coordsDisplay.innerHTML = `
            <strong>Coordinates:</strong><br>
            Latitude: ${lat.toFixed(6)}°<br>
            Longitude: ${lon.toFixed(6)}°
        `;
        this.coordsDisplay.style.display = 'block';
        
        // Hide after 5 seconds
        setTimeout(() => {
            this.coordsDisplay.style.display = 'none';
        }, 5000);
    }

    showError(message) {
        if (this.mapControls) {
            this.mapControls.showError(message);
        } else {
            console.error(message);
        }
    }
}

// Initialize application when page loads
document.addEventListener('DOMContentLoaded', () => {
    window.satelliteApp = new SatelliteMapApp();
});