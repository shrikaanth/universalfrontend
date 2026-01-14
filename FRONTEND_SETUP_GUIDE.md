# Frontend Components - Quick Setup Guide

## New Components Created

### 1. SchemeList Page
**Path**: `src/pages/SchemeList.jsx`

**Features**:
- Lists all incentive schemes by machine
- Shows version count and active status
- Create new scheme dialog
- Navigate to scheme builder, version history, or details

**Route**: Add to `App.js`:
```javascript
import SchemeList from './pages/SchemeList';

// In routes:
<Route path="/schemes" element={<SchemeList />} />
```

### 2. SchemeBuilder Wizard
**Path**: `src/pages/SchemeBuilder.jsx`

**Features**:
- 5-step wizard for scheme configuration
- **Step 1**: Basic Configuration (Basis Metric + UOM + Dates)
- **Step 2**: Calculation Mode Selection with examples
  - FLAT_ON_TOTAL
  - INCREMENTAL_TIERS
  - ABOVE_THRESHOLD_ONLY
- **Step 3**: Variants Configuration
- **Step 4**: Slabs Configuration (uses SlabEditor)
- **Step 5**: Review & Activate

**Route**: Add to `App.js`:
```javascript
import SchemeBuilder from './pages/SchemeBuilder';

// In routes:
<Route path="/schemes/:schemeId/edit" element={<SchemeBuilder />} />
```

### 3. SlabEditor Component
**Path**: `src/components/SlabEditor.jsx`

**Features**:
- **All New Fields**:
  - Slab Type (NORMAL, BONUS, PENALTY)
  - From/To Quantity
  - Rate Value & Unit
  - Apply On (TOTAL, INCREMENTAL, ABOVE_THRESHOLD_ONLY)
  - Min/Max Payout
- **Real-time Validation**:
  - Overlap detection
  - Gap detection
  - Range validation
  - Rate validation
- **Visual Feedback**:
  - Color-coded slab types
  - Validation warnings
  - Calculation mode help text

**Usage**:
```javascript
import SlabEditor from '../components/SlabEditor';

<SlabEditor
  variantId={variantId}
  calculationMode="INCREMENTAL_TIERS"
  basisUnit="MTR"
  onSlabsChange={(slabs) => console.log(slabs)}
/>
```

## How to Add to Navigation

### Option 1: Add to Sidebar (Recommended)
In your main layout/sidebar component, add:

```javascript
<ListItem button onClick={() => navigate('/schemes')}>
  <ListItemIcon>
    <SettingsIcon />
  </ListItemIcon>
  <ListItemText primary="Incentive Schemes" />
</ListItem>
```

### Option 2: Add to Dashboard
In `Dashboard.jsx`, add a card:

```javascript
<Card>
  <CardContent>
    <Typography variant="h6">Incentive Schemes</Typography>
    <Button
      variant="contained"
      onClick={() => navigate('/schemes')}
      sx={{ mt: 2 }}
    >
      Manage Schemes
    </Button>
  </CardContent>
</Card>
```

## Complete Route Setup

Add these routes to your `App.js` or router configuration:

```javascript
import SchemeList from './pages/SchemeList';
import SchemeBuilder from './pages/SchemeBuilder';

// In your Routes:
<Route path="/schemes" element={<SchemeList />} />
<Route path="/schemes/:schemeId/edit" element={<SchemeBuilder />} />
<Route path="/schemes/:schemeId/view" element={<SchemeDetails />} />
<Route path="/schemes/:schemeId/versions" element={<VersionHistory />} />
```

## Field Explanations

### Calculation Modes

**FLAT_ON_TOTAL**:
- Finds the slab that matches total production
- Applies that slab's rate to the ENTIRE quantity
- Example: 1200m production, slab 1001+ @ ₹0.50 → 1200 × ₹0.50 = ₹600

**INCREMENTAL_TIERS**:
- Applies each slab rate to its specific range
- Progressive calculation (like income tax brackets)
- Example: 250 pcs → (100@₹2) + (100@₹3) + (50@₹4) = ₹700

**ABOVE_THRESHOLD_ONLY**:
- Calculates incentive only on excess over target
- Example: 1250m produced, 1000m target → 250m excess @ ₹0.20 = ₹50

### Slab Types

**NORMAL**: Standard production slabs
**BONUS**: Additional incentive rules (e.g., efficiency bonus)
**PENALTY**: Deduction rules (e.g., changeover penalty)

### Apply On

**TOTAL**: Apply rate to total quantity in range
**INCREMENTAL**: Apply rate only to quantity in this specific range
**ABOVE_THRESHOLD_ONLY**: Apply only to quantity exceeding target

## Testing the UI

1. **Start both servers**:
   ```bash
   # Terminal 1 - Backend
   cd backend
   npm start

   # Terminal 2 - Frontend
   cd frontend
   npm start
   ```

2. **Navigate to**: `http://localhost:3000/schemes`

3. **Create a scheme**:
   - Click "Create Scheme"
   - Select a machine
   - Enter scheme name
   - Click "Create & Configure"

4. **Configure in wizard**:
   - Step 1: Select basis metric (PRODUCTION_QTY) and unit (MTR)
   - Step 2: Choose calculation mode (see examples)
   - Step 3: Add variants
   - Step 4: Add slabs with new fields
   - Step 5: Review and activate

## Screenshots Locations

The UI includes:
- ✅ Calculation mode dropdown with 3 options
- ✅ Slab type chips (color-coded)
- ✅ Min/Max payout fields
- ✅ Apply On selector
- ✅ Real-time validation warnings
- ✅ Calculation examples for each mode

## Next Steps

To fully integrate:
1. Add routes to `App.js`
2. Add navigation link to sidebar
3. Run database migrations
4. Test with demo data
5. Customize styling to match your theme

All backend APIs are ready and working! 🚀
