import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from '../api/axios';
import {
    Box,
    Card,
    CardContent,
    Typography,
    Button,
    Stepper,
    Step,
    StepLabel,
    TextField,
    MenuItem,
    Grid,
    Alert,
    FormControl,
    InputLabel,
    Select,
    Chip,
    Paper
} from '@mui/material';
import SlabEditor from '../components/SlabEditor';

const steps = [
    'Basic Configuration',
    'Calculation Mode',
    'Variants',
    'Slabs',
    'Preview & Activate'
];

const SchemeBuilder = () => {
    const { schemeId } = useParams();
    const navigate = useNavigate();
    const [activeStep, setActiveStep] = useState(0);
    const [scheme, setScheme] = useState(null);
    const [versionData, setVersionData] = useState({
        basis_metric_code: 'PRODUCTION_QTY',
        basis_uom_id: '',
        calculation_mode: 'FLAT_ON_TOTAL',
        rounding_rule: { method: 'round', precision: 2 },
        effective_from: new Date().toISOString().split('T')[0],
        effective_to: ''
    });
    const [variants, setVariants] = useState([]);
    const [metrics, setMetrics] = useState([]);
    const [uoms, setUoms] = useState([]);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchScheme();
        fetchMetrics();
        fetchUOMs();
    }, [schemeId]);

    const fetchScheme = async () => {
        try {
            const response = await axios.get(`/api/schemes/${schemeId}`);
            setScheme(response.data.data);
        } catch (err) {
            setError('Failed to fetch scheme');
        }
    };

    const fetchMetrics = async () => {
        try {
            const response = await axios.get('/api/metrics?is_derived=false');
            setMetrics(response.data.data || []);
        } catch (err) {
            console.error('Failed to fetch metrics');
        }
    };

    const fetchUOMs = async () => {
        try {
            const response = await axios.get('/api/uom');
            setUoms(response.data.data || []);
        } catch (err) {
            console.error('Failed to fetch UOMs');
        }
    };

    const handleNext = () => {
        setActiveStep((prevStep) => prevStep + 1);
    };

    const handleBack = () => {
        setActiveStep((prevStep) => prevStep - 1);
    };

    const handleCreateVersion = async () => {
        try {
            const response = await axios.post(`/api/schemes/${schemeId}/versions`, versionData);
            const versionId = response.data.data.version_id;

            // Move to next step to configure variants
            setActiveStep(2);
        } catch (err) {
            setError('Failed to create version: ' + err.response?.data?.message);
        }
    };

    const renderStepContent = (step) => {
        switch (step) {
            case 0:
                return (
                    <Box>
                        <Typography variant="h6" gutterBottom>
                            Basic Configuration
                        </Typography>
                        <Grid container spacing={3}>
                            <Grid item xs={12}>
                                <Alert severity="info">
                                    Configure the basis metric and unit for this incentive scheme.
                                    All production quantities will be normalized to this unit.
                                </Alert>
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <FormControl fullWidth>
                                    <InputLabel>Basis Metric</InputLabel>
                                    <Select
                                        value={versionData.basis_metric_code}
                                        label="Basis Metric"
                                        onChange={(e) => setVersionData({ ...versionData, basis_metric_code: e.target.value })}
                                    >
                                        {metrics.map((metric) => (
                                            <MenuItem key={metric.metric_code} value={metric.metric_code}>
                                                {metric.metric_name} ({metric.metric_code})
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <FormControl fullWidth>
                                    <InputLabel>Basis Unit (UOM)</InputLabel>
                                    <Select
                                        value={versionData.basis_uom_id}
                                        label="Basis Unit (UOM)"
                                        onChange={(e) => setVersionData({ ...versionData, basis_uom_id: e.target.value })}
                                    >
                                        {uoms.map((uom) => (
                                            <MenuItem key={uom.id} value={uom.id}>
                                                {uom.name} ({uom.code}) - {uom.uom_type}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    type="date"
                                    label="Effective From"
                                    value={versionData.effective_from}
                                    onChange={(e) => setVersionData({ ...versionData, effective_from: e.target.value })}
                                    InputLabelProps={{ shrink: true }}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    type="date"
                                    label="Effective To"
                                    value={versionData.effective_to}
                                    onChange={(e) => setVersionData({ ...versionData, effective_to: e.target.value })}
                                    InputLabelProps={{ shrink: true }}
                                    helperText="Leave blank for no end date"
                                />
                            </Grid>
                        </Grid>
                    </Box>
                );

            case 1:
                return (
                    <Box>
                        <Typography variant="h6" gutterBottom>
                            Calculation Mode
                        </Typography>
                        <Grid container spacing={3}>
                            <Grid item xs={12}>
                                <Alert severity="info">
                                    Choose how the incentive will be calculated based on production quantity.
                                </Alert>
                            </Grid>
                            <Grid item xs={12}>
                                <FormControl fullWidth>
                                    <InputLabel>Calculation Mode</InputLabel>
                                    <Select
                                        value={versionData.calculation_mode}
                                        label="Calculation Mode"
                                        onChange={(e) => setVersionData({ ...versionData, calculation_mode: e.target.value })}
                                    >
                                        <MenuItem value="FLAT_ON_TOTAL">
                                            <Box>
                                                <Typography variant="body1">Flat on Total</Typography>
                                                <Typography variant="caption" color="text.secondary">
                                                    Find matching slab and apply rate to entire quantity
                                                </Typography>
                                            </Box>
                                        </MenuItem>
                                        <MenuItem value="INCREMENTAL_TIERS">
                                            <Box>
                                                <Typography variant="body1">Incremental Tiers</Typography>
                                                <Typography variant="caption" color="text.secondary">
                                                    Apply each slab rate to its respective range (progressive)
                                                </Typography>
                                            </Box>
                                        </MenuItem>
                                        <MenuItem value="ABOVE_THRESHOLD_ONLY">
                                            <Box>
                                                <Typography variant="body1">Above Threshold Only</Typography>
                                                <Typography variant="caption" color="text.secondary">
                                                    Calculate incentive only on quantity exceeding target
                                                </Typography>
                                            </Box>
                                        </MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>

                            {/* Calculation Mode Examples */}
                            <Grid item xs={12}>
                                <Paper sx={{ p: 2, bgcolor: 'grey.50' }}>
                                    <Typography variant="subtitle2" gutterBottom>
                                        Example: {versionData.calculation_mode}
                                    </Typography>
                                    {versionData.calculation_mode === 'FLAT_ON_TOTAL' && (
                                        <Typography variant="body2">
                                            Production: 1200 meters<br />
                                            Slabs: 0-1000 @ ₹0.40, 1001+ @ ₹0.50<br />
                                            <strong>Calculation:</strong> 1200 × ₹0.50 = ₹600 (uses higher slab rate for all)
                                        </Typography>
                                    )}
                                    {versionData.calculation_mode === 'INCREMENTAL_TIERS' && (
                                        <Typography variant="body2">
                                            Production: 250 pieces<br />
                                            Slabs: 0-100 @ ₹2, 101-200 @ ₹3, 201+ @ ₹4<br />
                                            <strong>Calculation:</strong> (100×₹2) + (100×₹3) + (50×₹4) = ₹700
                                        </Typography>
                                    )}
                                    {versionData.calculation_mode === 'ABOVE_THRESHOLD_ONLY' && (
                                        <Typography variant="body2">
                                            Production: 1250 meters, Target: 1000 meters<br />
                                            Excess: 250 meters<br />
                                            Slabs: 0-500 @ ₹0.20<br />
                                            <strong>Calculation:</strong> 250 × ₹0.20 = ₹50 (only on excess)
                                        </Typography>
                                    )}
                                </Paper>
                            </Grid>

                            <Grid item xs={12} md={6}>
                                <FormControl fullWidth>
                                    <InputLabel>Rounding Method</InputLabel>
                                    <Select
                                        value={versionData.rounding_rule.method}
                                        label="Rounding Method"
                                        onChange={(e) => setVersionData({
                                            ...versionData,
                                            rounding_rule: { ...versionData.rounding_rule, method: e.target.value }
                                        })}
                                    >
                                        <MenuItem value="round">Round (nearest)</MenuItem>
                                        <MenuItem value="floor">Floor (round down)</MenuItem>
                                        <MenuItem value="ceil">Ceil (round up)</MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    type="number"
                                    label="Decimal Precision"
                                    value={versionData.rounding_rule.precision}
                                    onChange={(e) => setVersionData({
                                        ...versionData,
                                        rounding_rule: { ...versionData.rounding_rule, precision: parseInt(e.target.value) }
                                    })}
                                    inputProps={{ min: 0, max: 4 }}
                                />
                            </Grid>
                        </Grid>
                    </Box>
                );

            case 2:
                return (
                    <Box>
                        <Typography variant="h6" gutterBottom>
                            Variants Configuration
                        </Typography>
                        <Alert severity="info" sx={{ mb: 2 }}>
                            Variants allow different incentive rates for different product types or conditions.
                            You can add variants after creating the base version.
                        </Alert>
                        <Button variant="outlined" onClick={() => navigate(`/schemes/${schemeId}/variants/add`)}>
                            Add Variant
                        </Button>
                    </Box>
                );

            case 3:
                return (
                    <Box>
                        <Typography variant="h6" gutterBottom>
                            Slab Configuration
                        </Typography>
                        {variants.length > 0 ? (
                            <SlabEditor
                                variantId={variants[0]?.id}
                                calculationMode={versionData.calculation_mode}
                                basisUnit={uoms.find(u => u.id === versionData.basis_uom_id)?.code || 'MTR'}
                            />
                        ) : (
                            <Alert severity="warning">
                                Please create at least one variant before configuring slabs.
                            </Alert>
                        )}
                    </Box>
                );

            case 4:
                return (
                    <Box>
                        <Typography variant="h6" gutterBottom>
                            Review & Activate
                        </Typography>
                        <Alert severity="success" sx={{ mb: 2 }}>
                            Your scheme configuration is complete. Review the details and activate when ready.
                        </Alert>
                        <Grid container spacing={2}>
                            <Grid item xs={12} md={6}>
                                <Card variant="outlined">
                                    <CardContent>
                                        <Typography variant="subtitle2" color="text.secondary">
                                            Calculation Mode
                                        </Typography>
                                        <Typography variant="h6">
                                            {versionData.calculation_mode}
                                        </Typography>
                                    </CardContent>
                                </Card>
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <Card variant="outlined">
                                    <CardContent>
                                        <Typography variant="subtitle2" color="text.secondary">
                                            Basis Unit
                                        </Typography>
                                        <Typography variant="h6">
                                            {uoms.find(u => u.id === versionData.basis_uom_id)?.name || 'Not set'}
                                        </Typography>
                                    </CardContent>
                                </Card>
                            </Grid>
                        </Grid>
                    </Box>
                );

            default:
                return 'Unknown step';
        }
    };

    return (
        <Box sx={{ p: 3 }}>
            <Typography variant="h4" gutterBottom>
                Scheme Builder: {scheme?.scheme_name}
            </Typography>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    {error}
                </Alert>
            )}

            <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
                {steps.map((label) => (
                    <Step key={label}>
                        <StepLabel>{label}</StepLabel>
                    </Step>
                ))}
            </Stepper>

            <Card>
                <CardContent>
                    {renderStepContent(activeStep)}
                </CardContent>
            </Card>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 3 }}>
                <Button
                    disabled={activeStep === 0}
                    onClick={handleBack}
                >
                    Back
                </Button>
                <Box>
                    {activeStep === steps.length - 1 ? (
                        <Button variant="contained" color="success">
                            Activate Scheme
                        </Button>
                    ) : activeStep === 0 ? (
                        <Button variant="contained" onClick={handleCreateVersion}>
                            Create Version & Continue
                        </Button>
                    ) : (
                        <Button variant="contained" onClick={handleNext}>
                            Next
                        </Button>
                    )}
                </Box>
            </Box>
        </Box>
    );
};

export default SchemeBuilder;
