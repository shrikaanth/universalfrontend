import React, { useState, useEffect } from 'react';
import axios from '../api/axios';
import {
    Box,
    Card,
    CardContent,
    Typography,
    Button,
    TextField,
    MenuItem,
    Grid,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    IconButton,
    Chip,
    Alert,
    FormControl,
    InputLabel,
    Select,
    InputAdornment,
    Tooltip
} from '@mui/material';
import {
    Add as AddIcon,
    Delete as DeleteIcon,
    Edit as EditIcon,
    Save as SaveIcon,
    Cancel as CancelIcon,
    Warning as WarningIcon
} from '@mui/icons-material';

const SlabEditor = ({ variantId, calculationMode, basisUnit, onSlabsChange }) => {
    const [slabs, setSlabs] = useState([]);
    const [uoms, setUoms] = useState([]);
    const [editingId, setEditingId] = useState(null);
    const [newSlab, setNewSlab] = useState({
        slab_type: 'NORMAL',
        from_qty: '',
        to_qty: '',
        rate_value: '',
        rate_unit: 'Rs_per_mtr',
        rate_uom_id: null,
        apply_on: 'TOTAL',
        min_payout: '',
        max_payout: ''
    });
    const [validationErrors, setValidationErrors] = useState([]);

    useEffect(() => {
        if (variantId) {
            fetchSlabs();
        }
        fetchUOMs();
    }, [variantId]);

    const fetchSlabs = async () => {
        try {
            // Slabs are loaded as part of variant data
            // This is a placeholder - adjust based on your API structure
            const response = await axios.get(`/api/schemes/variants/${variantId}`);
            setSlabs(response.data.data.slabs || []);
        } catch (err) {
            console.error('Failed to fetch slabs');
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

    const validateSlabs = (slabList) => {
        const errors = [];
        const sortedSlabs = [...slabList].sort((a, b) => parseFloat(a.from_qty) - parseFloat(b.from_qty));

        sortedSlabs.forEach((slab, index) => {
            const from = parseFloat(slab.from_qty);
            const to = slab.to_qty ? parseFloat(slab.to_qty) : Infinity;

            // Check range validity
            if (to !== Infinity && from >= to) {
                errors.push(`Slab ${index + 1}: From quantity must be less than To quantity`);
            }

            // Check for overlaps
            if (index < sortedSlabs.length - 1) {
                const nextSlab = sortedSlabs[index + 1];
                const nextFrom = parseFloat(nextSlab.from_qty);

                if (to > nextFrom) {
                    errors.push(`Slab ${index + 1}: Overlaps with next slab`);
                } else if (to < nextFrom && to !== Infinity) {
                    errors.push(`Slab ${index + 1}: Gap detected before next slab`);
                }
            }

            // Check rate
            if (!slab.rate_value || parseFloat(slab.rate_value) <= 0) {
                errors.push(`Slab ${index + 1}: Rate must be a positive number`);
            }

            // Check min/max payout
            if (slab.min_payout && slab.max_payout) {
                if (parseFloat(slab.min_payout) > parseFloat(slab.max_payout)) {
                    errors.push(`Slab ${index + 1}: Min payout cannot exceed max payout`);
                }
            }
        });

        setValidationErrors(errors);
        return errors.length === 0;
    };

    const handleAddSlab = async () => {
        try {
            const response = await axios.post('/api/schemes/slabs', {
                variant_id: variantId,
                ...newSlab
            });

            const updatedSlabs = [...slabs, response.data.data];
            setSlabs(updatedSlabs);
            validateSlabs(updatedSlabs);

            // Reset form
            setNewSlab({
                slab_type: 'NORMAL',
                from_qty: '',
                to_qty: '',
                rate_value: '',
                rate_unit: 'Rs_per_mtr',
                rate_uom_id: null,
                apply_on: 'TOTAL',
                min_payout: '',
                max_payout: ''
            });

            if (onSlabsChange) onSlabsChange(updatedSlabs);
        } catch (err) {
            console.error('Failed to add slab:', err);
        }
    };

    const handleDeleteSlab = async (slabId) => {
        try {
            await axios.delete(`/api/schemes/slabs/${slabId}`);
            const updatedSlabs = slabs.filter(s => s.id !== slabId);
            setSlabs(updatedSlabs);
            validateSlabs(updatedSlabs);
            if (onSlabsChange) onSlabsChange(updatedSlabs);
        } catch (err) {
            console.error('Failed to delete slab:', err);
        }
    };

    const getCalculationModeHelp = () => {
        const helps = {
            FLAT_ON_TOTAL: 'Find matching slab based on total quantity and apply rate to entire quantity',
            INCREMENTAL_TIERS: 'Apply each slab rate to its respective quantity range (progressive)',
            ABOVE_THRESHOLD_ONLY: 'Calculate incentive only on quantity exceeding the target'
        };
        return helps[calculationMode] || '';
    };

    return (
        <Box>
            <Box sx={{ mb: 3 }}>
                <Typography variant="h6" gutterBottom>
                    Slab Configuration
                </Typography>
                <Alert severity="info" sx={{ mb: 2 }}>
                    <strong>Calculation Mode: {calculationMode}</strong>
                    <br />
                    {getCalculationModeHelp()}
                </Alert>
            </Box>

            {validationErrors.length > 0 && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" gutterBottom>
                        <WarningIcon fontSize="small" sx={{ verticalAlign: 'middle', mr: 1 }} />
                        Validation Issues:
                    </Typography>
                    <ul style={{ margin: 0, paddingLeft: 20 }}>
                        {validationErrors.map((error, index) => (
                            <li key={index}>{error}</li>
                        ))}
                    </ul>
                </Alert>
            )}

            {/* Existing Slabs Table */}
            <TableContainer component={Paper} sx={{ mb: 3 }}>
                <Table size="small">
                    <TableHead>
                        <TableRow>
                            <TableCell>Type</TableCell>
                            <TableCell>From Qty</TableCell>
                            <TableCell>To Qty</TableCell>
                            <TableCell>Rate</TableCell>
                            <TableCell>Unit</TableCell>
                            <TableCell>Apply On</TableCell>
                            <TableCell>Min/Max Payout</TableCell>
                            <TableCell align="right">Actions</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {slabs.map((slab, index) => (
                            <TableRow key={slab.id}>
                                <TableCell>
                                    <Chip
                                        label={slab.slab_type}
                                        size="small"
                                        color={
                                            slab.slab_type === 'NORMAL' ? 'primary' :
                                                slab.slab_type === 'BONUS' ? 'success' : 'error'
                                        }
                                    />
                                </TableCell>
                                <TableCell>{slab.from_qty}</TableCell>
                                <TableCell>{slab.to_qty || '∞'}</TableCell>
                                <TableCell>₹ {slab.rate_value}</TableCell>
                                <TableCell>{slab.rate_unit}</TableCell>
                                <TableCell>
                                    <Chip label={slab.apply_on || 'TOTAL'} size="small" variant="outlined" />
                                </TableCell>
                                <TableCell>
                                    {slab.min_payout && `Min: ₹${slab.min_payout}`}
                                    {slab.min_payout && slab.max_payout && <br />}
                                    {slab.max_payout && `Max: ₹${slab.max_payout}`}
                                </TableCell>
                                <TableCell align="right">
                                    <IconButton size="small" onClick={() => handleDeleteSlab(slab.id)}>
                                        <DeleteIcon fontSize="small" />
                                    </IconButton>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>

            {/* Add New Slab Form */}
            <Card variant="outlined">
                <CardContent>
                    <Typography variant="subtitle1" gutterBottom>
                        Add New Slab
                    </Typography>
                    <Grid container spacing={2}>
                        <Grid item xs={12} sm={6} md={3}>
                            <FormControl fullWidth size="small">
                                <InputLabel>Slab Type</InputLabel>
                                <Select
                                    value={newSlab.slab_type}
                                    label="Slab Type"
                                    onChange={(e) => setNewSlab({ ...newSlab, slab_type: e.target.value })}
                                >
                                    <MenuItem value="NORMAL">Normal</MenuItem>
                                    <MenuItem value="BONUS">Bonus</MenuItem>
                                    <MenuItem value="PENALTY">Penalty</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>

                        <Grid item xs={12} sm={6} md={2}>
                            <TextField
                                fullWidth
                                size="small"
                                label="From Quantity"
                                type="number"
                                value={newSlab.from_qty}
                                onChange={(e) => setNewSlab({ ...newSlab, from_qty: e.target.value })}
                                InputProps={{
                                    endAdornment: <InputAdornment position="end">{basisUnit}</InputAdornment>
                                }}
                            />
                        </Grid>

                        <Grid item xs={12} sm={6} md={2}>
                            <TextField
                                fullWidth
                                size="small"
                                label="To Quantity"
                                type="number"
                                value={newSlab.to_qty}
                                onChange={(e) => setNewSlab({ ...newSlab, to_qty: e.target.value })}
                                placeholder="Leave blank for ∞"
                                InputProps={{
                                    endAdornment: <InputAdornment position="end">{basisUnit}</InputAdornment>
                                }}
                            />
                        </Grid>

                        <Grid item xs={12} sm={6} md={2}>
                            <TextField
                                fullWidth
                                size="small"
                                label="Rate Value"
                                type="number"
                                value={newSlab.rate_value}
                                onChange={(e) => setNewSlab({ ...newSlab, rate_value: e.target.value })}
                                InputProps={{
                                    startAdornment: <InputAdornment position="start">₹</InputAdornment>
                                }}
                            />
                        </Grid>

                        <Grid item xs={12} sm={6} md={3}>
                            <FormControl fullWidth size="small">
                                <InputLabel>Rate Unit</InputLabel>
                                <Select
                                    value={newSlab.rate_unit}
                                    label="Rate Unit"
                                    onChange={(e) => setNewSlab({ ...newSlab, rate_unit: e.target.value })}
                                >
                                    <MenuItem value="Rs_per_mtr">₹ per Meter</MenuItem>
                                    <MenuItem value="Rs_per_100mtr">₹ per 100 Meters</MenuItem>
                                    <MenuItem value="Rs_per_kg">₹ per Kg</MenuItem>
                                    <MenuItem value="Rs_per_nos">₹ per Piece</MenuItem>
                                    <MenuItem value="Rs_per_hour">₹ per Hour</MenuItem>
                                    <MenuItem value="Rs_per_worker">₹ per Worker</MenuItem>
                                    <MenuItem value="fixed_amount">Fixed Amount</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>

                        <Grid item xs={12} sm={6} md={3}>
                            <FormControl fullWidth size="small">
                                <InputLabel>Apply On</InputLabel>
                                <Select
                                    value={newSlab.apply_on}
                                    label="Apply On"
                                    onChange={(e) => setNewSlab({ ...newSlab, apply_on: e.target.value })}
                                >
                                    <MenuItem value="TOTAL">Total Quantity</MenuItem>
                                    <MenuItem value="INCREMENTAL">Incremental</MenuItem>
                                    <MenuItem value="ABOVE_THRESHOLD_ONLY">Above Threshold Only</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>

                        <Grid item xs={12} sm={6} md={2}>
                            <TextField
                                fullWidth
                                size="small"
                                label="Min Payout"
                                type="number"
                                value={newSlab.min_payout}
                                onChange={(e) => setNewSlab({ ...newSlab, min_payout: e.target.value })}
                                placeholder="Optional"
                                InputProps={{
                                    startAdornment: <InputAdornment position="start">₹</InputAdornment>
                                }}
                            />
                        </Grid>

                        <Grid item xs={12} sm={6} md={2}>
                            <TextField
                                fullWidth
                                size="small"
                                label="Max Payout"
                                type="number"
                                value={newSlab.max_payout}
                                onChange={(e) => setNewSlab({ ...newSlab, max_payout: e.target.value })}
                                placeholder="Optional"
                                InputProps={{
                                    startAdornment: <InputAdornment position="start">₹</InputAdornment>
                                }}
                            />
                        </Grid>

                        <Grid item xs={12} md={2}>
                            <Button
                                fullWidth
                                variant="contained"
                                startIcon={<AddIcon />}
                                onClick={handleAddSlab}
                                disabled={!newSlab.from_qty || !newSlab.rate_value}
                            >
                                Add Slab
                            </Button>
                        </Grid>
                    </Grid>
                </CardContent>
            </Card>

            {/* Helper Text */}
            <Box sx={{ mt: 2 }}>
                <Typography variant="caption" color="text.secondary">
                    <strong>Tip:</strong> Slabs are automatically ordered by "From Quantity".
                    Leave "To Quantity" blank for the last slab to apply to all quantities above.
                </Typography>
            </Box>
        </Box>
    );
};

export default SlabEditor;
