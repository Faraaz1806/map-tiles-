# High Quality Satellite Map with Cesium and Google Earth Engine

This project creates a high-quality satellite imagery map using Cesium.js frontend and Python Flask backend with Google Earth Engine integration.

## Features

- **High-resolution satellite imagery** from multiple sources:
  - Google Earth Engine (Landsat 8, Sentinel-2, MODIS)
  - Bing Maps Aerial
  - Mapbox Satellite
  - ESRI World Imagery

- **Advanced Analysis Tools**:
  - NDVI (Normalized Difference Vegetation Index) analysis
  - Real-time tile loading with quality controls
  - Interactive map controls and layer management

- **Performance Optimizations**:
  - Efficient tile caching
  - Dynamic quality adjustment
  - Background tile preloading

## Project Structure

```
map view/
├── index.html                 # Main HTML file
├── css/
│   └── style.css             # Styling for the application
├── js/
│   ├── config.js             # Configuration settings
│   ├── satellite-providers.js # Satellite imagery providers
│   ├── map-controls.js       # UI controls and interactions
│   └── main.js              # Main application logic
├── backend/
│   ├── app.py               # Flask server with Earth Engine
│   └── requirements.txt     # Python dependencies
└── credential/
    ├── .env                 # Environment variables
    └── blue-carbon-mrv-*.json # Service account credentials
```

## Setup Instructions

### 1. Python Backend Setup

1. **Install Python dependencies**:
```bash
cd backend
pip install -r requirements.txt
```

2. **Authenticate with Google Earth Engine**:
```bash
earthengine authenticate
```

3. **Start the Flask server**:
```bash
python app.py
```

The server will run on `http://localhost:5000`

### 2. Frontend Setup

1. **Open `index.html`** in a web browser
2. **Configure API tokens** in `js/config.js`:
   - Add your Mapbox token (optional)
   - Bing Maps key (optional)

### 3. Usage

1. **Select imagery source** from the dropdown:
   - **Google**: Uses Google Earth Engine via Python backend
   - **Bing**: High-quality Bing Maps aerial imagery
   - **Mapbox**: Mapbox satellite imagery (requires token)
   - **ESRI**: ESRI World Imagery service

2. **Adjust quality settings**:
   - High (512px tiles)
   - Ultra (1024px tiles)
   - Maximum (2048px tiles)

3. **Use analysis tools**:
   - Click "Add NDVI Layer" for vegetation analysis
   - Click "Refresh Tiles" for current view high-resolution
   - Click "Download View" to save current map view

## API Endpoints

### Backend Endpoints

- `GET /` - Server status
- `GET /api/satellite-tiles/<collection>` - Get satellite tiles
- `GET /api/high-resolution-tiles` - Get high-res tiles for location
- `GET /api/ndvi-analysis` - Get NDVI analysis layer
- `GET /api/available-collections` - List available satellite collections

### Parameters

- `start_date`, `end_date` - Date range for imagery
- `cloud_cover` - Maximum cloud cover percentage
- `lon`, `lat` - Location coordinates
- `zoom` - Zoom level for tiles

## Configuration

### Environment Variables (.env)

```env
EE_SERVICE_ACCOUNT_EMAIL="your-service-account@project.iam.gserviceaccount.com"
EE_PRIVATE_KEY_FILE="credential/your-key-file.json"
CESIUM_TOKEN="your-cesium-ion-token"
```

### Google Earth Engine Collections

- **Landsat 8**: `LANDSAT/LC08/C02/T1_L2` (30m resolution)
- **Sentinel-2**: `COPERNICUS/S2_SR_HARMONIZED` (10m resolution)
- **MODIS**: `MODIS/006/MOD09GA` (250m resolution)

## Performance Tips

1. **Use appropriate zoom levels** - Higher zoom = more tiles = slower loading
2. **Limit cloud cover** - Lower cloud cover = better image quality
3. **Cache tiles** - The application automatically caches tiles for better performance
4. **Adjust quality** - Use lower quality for overview, higher for detailed analysis

## Troubleshooting

### Backend Connection Issues

1. **Check if Python server is running**:
```bash
curl http://localhost:5000/
```

2. **Verify Earth Engine authentication**:
```bash
earthengine authenticate --quiet
```

3. **Check service account permissions** in Google Cloud Console

### Frontend Issues

1. **Check browser console** for JavaScript errors
2. **Verify Cesium token** is valid
3. **Ensure CORS is enabled** on the backend

## Advanced Features

### Custom Imagery Providers

Add your own imagery providers in `satellite-providers.js`:

```javascript
getCustomProvider() {
    return new Cesium.UrlTemplateImageryProvider({
        url: 'https://your-tile-server/{z}/{x}/{y}.png',
        credit: 'Your Custom Provider'
    });
}
```

### Analysis Tools

Extend NDVI analysis with other indices:

```python
# In app.py, add new analysis endpoints
@app.route('/api/ndwi-analysis')
def get_ndwi_analysis():
    # Normalized Difference Water Index
    pass
```

## License

This project is for educational and research purposes. Please ensure you comply with the terms of service for all imagery providers used.

## Support

For issues related to:
- **Google Earth Engine**: Check the [GEE documentation](https://developers.google.com/earth-engine)
- **Cesium.js**: Visit [Cesium documentation](https://cesium.com/docs/)
- **Flask**: See [Flask documentation](https://flask.palletsprojects.com/)