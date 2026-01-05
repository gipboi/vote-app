# Example Candidates Data

This file shows the structure of candidate data for reference.

## Sample Candidates

### Most Supportive Staff

```json
{
  "name": "Ranele Medivar",
  "avatar": "https://example.com/ranele.jpg",
  "category": "most-supportive",
  "country": "El Salvador",
  "votes": 0,
  "active": true
}
```

```json
{
  "name": "Chelsea Fernandez",
  "avatar": "https://example.com/chelsea.jpg",
  "category": "most-supportive",
  "country": "Philippines",
  "votes": 0,
  "active": true
}
```

### Most Loved Staff

```json
{
  "name": "Angela Yuriar",
  "avatar": "https://example.com/angela.jpg",
  "category": "most-loved",
  "country": "Mexico",
  "votes": 0,
  "active": true
}
```

## Excel Import Format

Create an Excel file (`.xlsx`) with these columns:

| name | avatar | category | country |
|------|--------|----------|---------|
| John Doe | https://i.pravatar.cc/300?img=1 | most-supportive | USA |
| Jane Smith | https://i.pravatar.cc/300?img=2 | most-loved | UK |
| Bob Johnson | https://i.pravatar.cc/300?img=3 | best-performer | Canada |

### Notes:

- **name**: Required. Full name of the candidate
- **avatar**: Required. Direct URL to image (must be accessible publicly)
- **category**: Required. Must match one of your category IDs (e.g., "most-supportive")
- **country**: Optional. Country or location

## Free Image Placeholders

For testing, you can use:

- **Pravatar**: `https://i.pravatar.cc/300?img=X` (replace X with 1-70)
- **UI Avatars**: `https://ui-avatars.com/api/?name=John+Doe&size=300`
- **Placeholder**: `https://via.placeholder.com/300x400?text=Name`

## Real Production Images

For production, recommended services:

1. **Firebase Storage** (recommended)
   - Upload to Firebase Storage
   - Get public URL
   - Automatic CDN delivery

2. **Cloudinary** (free tier available)
   - Image optimization
   - Automatic transforms
   - CDN delivery

3. **ImgBB** (free API)
   - Simple image hosting
   - Direct links

## Category IDs Reference

Based on default configuration:

- `most-supportive` → Most Supportive Staff
- `most-loved` → Most Loved Staff  
- `best-performer` → Best Performer

**Important**: Category IDs must match exactly (case-sensitive) with what's in `src/config/firebase.js`

## Batch Import via Admin Panel

1. Create Excel file with candidates
2. Go to admin panel
3. Click "Import từ Excel"
4. Select your `.xlsx` file
5. Wait for confirmation
6. Check results table

## Manual Firestore Import (Advanced)

If you need to import many candidates at once, you can use the Firebase Console:

1. Go to Firestore Database
2. Click "Start collection"
3. Collection ID: `candidates`
4. Add documents with structure:

```javascript
{
  name: "Candidate Name",
  avatar: "https://...",
  image: "https://...",  // Same as avatar
  category: "most-supportive",
  country: "Country Name",
  votes: 0,
  active: true,
  createdAt: [Timestamp]
}
```

## Validation Rules

When importing data, ensure:

✅ URLs are valid and publicly accessible  
✅ Images are appropriate resolution (recommended 800x1000px)  
✅ Category IDs exist in configuration  
✅ Names are unique (though not enforced)  
✅ No special characters that might break HTML  

## Testing Data

For quick testing, here's a set you can import:

```csv
name,avatar,category,country
Alice Johnson,https://i.pravatar.cc/300?img=5,most-supportive,USA
Bob Williams,https://i.pravatar.cc/300?img=12,most-supportive,UK
Carol Davis,https://i.pravatar.cc/300?img=20,most-loved,Canada
David Miller,https://i.pravatar.cc/300?img=33,most-loved,Australia
Emma Wilson,https://i.pravatar.cc/300?img=47,best-performer,Germany
```

Save as `test-candidates.csv`, open in Excel, save as `.xlsx`, then import!
