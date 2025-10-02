// Map controls and UI interactions
class MapControls {
    constructor(viewer) {
        this.viewer = viewer;
        this.currentProvider = null;
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Base layer selection
        document.getElementById('baseLayerSelect').addEventListener('change', (e) => {
            this.changeBaseLayer(e.target.value);
        });

        // Quality selection
        document.getElementById('qualitySelect').addEventListener('change', (e) => {
            this.changeQuality(e.target.value);
        });

        // Refresh button
        document.getElementById('refreshBtn').addEventListener('click', () => {
            this.refreshTiles();
        });

        // Download button
        document.getElementById('downloadBtn').addEventListener('click', () => {
            this.downloadCurrentView();
        });
    }

    async changeBaseLayer(layerType) {
        this.showLoading(true);
        
        try {
            let provider = null;
            
            switch (layerType) {
                case 'bing':
                    // Use OpenStreetMap as Bing fallback
                    provider = satelliteProviders.getOpenStreetMap();
                    break;
                    
                case 'google':
                    // Test backend connection first
                    const isConnected = await satelliteProviders.testBackendConnection();
                    if (!isConnected) {
                        this.showError('Python backend not running. Using ESRI imagery.');
                        provider = satelliteProviders.getESRIWorldImagery();
                    } else {
                        provider = await satelliteProviders.getGEETiles('sentinel2');
                        if (!provider) {
                            provider = satelliteProviders.getESRIWorldImagery();
                        }
                    }
                    break;
                    
                case 'mapbox':
                    provider = satelliteProviders.getMapboxSatellite();
                    if (!provider) {
                        provider = satelliteProviders.getESRIWorldImagery();
                    }
                    break;
                    
                case 'esri':
                    provider = satelliteProviders.getESRIWorldImagery();
                    break;
            }

            if (provider) {
                // Remove existing imagery layers
                this.viewer.imageryLayers.removeAll();
                
                // Add new provider
                this.viewer.imageryLayers.addImageryProvider(provider);
                this.currentProvider = provider;
                
                this.showSuccess(`Loaded ${layerType.toUpperCase()} satellite imagery`);
            } else {
                this.showError(`Failed to load ${layerType} imagery`);
            }
        } catch (error) {
            console.error('Error changing base layer:', error);
            this.showError(`Error: ${error.message}`);
        } finally {
            this.showLoading(false);
        }
    }

    changeQuality(quality) {
        // This would affect tile size for custom providers
        console.log(`Quality changed to: ${quality}`);
        
        // For Google Earth Engine, we can request different resolutions
        if (this.currentProvider) {
            // Refresh with new quality settings
            this.refreshTiles();
        }
    }

    async refreshTiles() {
        this.showLoading(true);
        
        try {
            // Get current camera position
            const camera = this.viewer.camera;
            const cartographic = camera.positionCartographic;
            const lon = Cesium.Math.toDegrees(cartographic.longitude);
            const lat = Cesium.Math.toDegrees(cartographic.latitude);
            
            // Get current base layer selection
            const layerType = document.getElementById('baseLayerSelect').value;
            
            if (layerType === 'google') {
                // Get high-resolution tiles for current view
                const provider = await satelliteProviders.getHighResolutionTiles(lon, lat);
                if (provider) {
                    this.viewer.imageryLayers.removeAll();
                    this.viewer.imageryLayers.addImageryProvider(provider);
                    this.showSuccess('High-resolution tiles loaded for current view');
                }
            } else {
                // For other providers, just trigger a refresh
                this.viewer.scene.requestRender();
                this.showSuccess('Tiles refreshed');
            }
        } catch (error) {
            console.error('Error refreshing tiles:', error);
            this.showError(`Refresh failed: ${error.message}`);
        } finally {
            this.showLoading(false);
        }
    }

    downloadCurrentView() {
        try {
            // Capture current view as image
            const canvas = this.viewer.scene.canvas;
            const image = canvas.toDataURL('image/png');
            
            // Create download link
            const link = document.createElement('a');
            link.download = `satellite-view-${new Date().toISOString().split('T')[0]}.png`;
            link.href = image;
            link.click();
            
            this.showSuccess('View downloaded successfully');
        } catch (error) {
            console.error('Error downloading view:', error);
            this.showError('Download failed');
        }
    }

    // Add NDVI analysis layer
    async addNDVILayer() {
        this.showLoading(true);
        
        try {
            const camera = this.viewer.camera;
            const cartographic = camera.positionCartographic;
            const lon = Cesium.Math.toDegrees(cartographic.longitude);
            const lat = Cesium.Math.toDegrees(cartographic.latitude);
            
            const provider = await satelliteProviders.getNDVITiles(lon, lat);
            if (provider) {
                this.viewer.imageryLayers.addImageryProvider(provider);
                this.showSuccess('NDVI analysis layer added');
            }
        } catch (error) {
            console.error('Error adding NDVI layer:', error);
            this.showError('Failed to add NDVI layer');
        } finally {
            this.showLoading(false);
        }
    }

    showLoading(show) {
        const indicator = document.getElementById('loadingIndicator');
        indicator.style.display = show ? 'block' : 'none';
    }

    showSuccess(message) {
        this.showNotification(message, 'success');
    }

    showError(message) {
        this.showNotification(message, 'error');
    }

    showNotification(message, type) {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#4CAF50' : '#f44336'};
            color: white;
            padding: 15px 20px;
            border-radius: 5px;
            z-index: 10000;
            box-shadow: 0 2px 10px rgba(0,0,0,0.3);
            animation: slideIn 0.3s ease;
        `;
        
        document.body.appendChild(notification);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }
}

// Add CSS for animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(style);