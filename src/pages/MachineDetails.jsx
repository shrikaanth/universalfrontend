import React, { useState, useEffect } from 'react';
import {
    Box,
    Card,
    Typography,
    Grid,
    Button,
    Chip,
    Divider,
    Breadcrumbs,
    Link,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    CircularProgress,
    IconButton,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    MenuItem,
    Alert,
    InputAdornment
} from '@mui/material';
import {
    NavigateNext as NavigateNextIcon,
    ArrowBack as ArrowBackIcon,
    Add as AddIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    Warning as WarningIcon
} from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import axios from '../api/axios';

const MachineDetails = () => {
    const { machineId } = useParams();
    const navigate = useNavigate();
    const [machine, setMachine] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Dialog states for slabs
    const [openSlabDialog, setOpenSlabDialog] = useState(false);
    const [currentScheme, setCurrentScheme] = useState(null);
    const [currentVariant, setCurrentVariant] = useState(null);
    const [editingSlab, setEditingSlab] = useState(null);
    const [slabForm, setSlabForm] = useState({
        slab_number: '',
        diameter_min: '',
        diameter_max: '',
        production_min: '',
        production_max: '',
        incentive_rate: '',
        rate_unit: 'per_100_meter',
        description: ''
    });

    // Dialog states for variants
    const [openVariantDialog, setOpenVariantDialog] = useState(false);
    const [variantForm, setVariantForm] = useState({
        variant_name: '',
        param_json: {}
    });

    useEffect(() => {
        if (machineId) fetchMachineDetails();
    }, [machineId]);

    const fetchMachineDetails = async () => {
        try {
            setLoading(true);
            const response = await axios.get(`/master/machines/details/${machineId}`);
            if (response.data.success) {
                setMachine(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching machine details:', error);
            setError('Failed to load machine details');
        } finally {
            setLoading(false);
        }
    };

    const handleAddSlab = (scheme, variant) => {
        setCurrentScheme(scheme);
        setCurrentVariant(variant);
        setEditingSlab(null);
        // Calculate next slab number
        const nextNumber = variant.slabs && variant.slabs.length > 0
            ? Math.max(...variant.slabs.map(s => s.slab_order || 0)) + 1
            : 1;

        setSlabForm({
            slab_number: nextNumber,
            diameter_min: '',
            diameter_max: '',
            production_min: '',
            production_max: '',
            incentive_rate: '',
            rate_unit: 'per_100_meter',
            description: ''
        });
        setOpenSlabDialog(true);
    };

    const handleEditSlab = (scheme, variant, slab) => {
        setCurrentScheme(scheme);
        setCurrentVariant(variant);
        setEditingSlab(slab);
        setSlabForm({
            slab_number: slab.slab_order || slab.slab_number,
            diameter_min: slab.diameter_min || '',
            diameter_max: slab.diameter_max || '',
            production_min: slab.from_qty || '', // Mapped from DB from_qty
            production_max: slab.to_qty || '',   // Mapped from DB to_qty
            incentive_rate: slab.rate_value,     // Mapped from DB rate_value
            rate_unit: slab.rate_unit || 'Rs_per_100mtr',
            description: slab.description || ''
        });
        setOpenSlabDialog(true);
    };

    const handleDeleteSlab = async (slabId) => {
        if (!window.confirm('Are you sure you want to delete this slab?')) return;

        try {
            await axios.delete(`/schemes/slab/${slabId}`);
            fetchMachineDetails(); // Refresh
        } catch (error) {
            console.error('Error deleting slab:', error);
            alert('Failed to delete slab');
        }
    };

    const handleSaveSlab = async () => {
        try {
            const payload = {
                variant_id: currentVariant?.id,
                production_min: slabForm.production_min !== '' ? parseFloat(slabForm.production_min) : null,
                production_max: slabForm.production_max !== '' ? parseFloat(slabForm.production_max) : null,
                rate_value: parseFloat(slabForm.incentive_rate),
                rate_unit: slabForm.rate_unit,
                slab_number: slabForm.slab_number
            };

            if (editingSlab) {
                await axios.put(`/schemes/slab/${editingSlab.id}`, payload);
            } else {
                await axios.post('/schemes/slab', payload);
            }

            setOpenSlabDialog(false);
            fetchMachineDetails(); // Refresh data
        } catch (error) {
            console.error('Error saving slab:', error);
            alert('Failed to save slab');
        }
    };

    // Variant Handlers
    const handleAddVariant = (scheme) => {
        setCurrentScheme(scheme);
        setVariantForm({
            variant_name: '',
            param_json: {}
        });
        setOpenVariantDialog(true);
    };

    const handleSaveVariant = async () => {
        try {
            await axios.post('/schemes/variant', {
                scheme_id: currentScheme.id,
                variant_name: variantForm.variant_name,
                param_json: variantForm.param_json
            });
            setOpenVariantDialog(false);
            fetchMachineDetails();
        } catch (error) {
            console.error('Error saving variant:', error);
            alert('Failed to save variant');
        }
    };

    if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}><CircularProgress /></Box>;
    if (!machine) return <Alert severity="error">Machine not found</Alert>;

    return (
        <Box>
            {/* Breadcrumbs */}
            <Breadcrumbs separator={<NavigateNextIcon fontSize="small" />} sx={{ mb: 3 }}>
                <Link color="inherit" href="/masters" onClick={(e) => { e.preventDefault(); navigate('/masters'); }}>
                    Masters
                </Link>
                <Link color="inherit" href="/masters/machines" onClick={(e) => { e.preventDefault(); navigate('/masters/machines'); }}>
                    Machines
                </Link>
                <Typography color="text.primary">{machine.name}</Typography>
            </Breadcrumbs>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <IconButton onClick={() => navigate('/masters/machines')} size="small">
                        <ArrowBackIcon />
                    </IconButton>
                    <Box>
                        <Typography variant="h4" fontWeight={700}>
                            {machine.name}
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                            <Chip label={machine.code} size="small" variant="outlined" />
                            <Chip
                                label={machine.division_name}
                                size="small"
                                sx={{ bgcolor: 'primary.light', color: 'primary.main', fontWeight: 600 }}
                            />
                            <Typography variant="body2" color="text.secondary">
                                {machine.department_name} • {machine.section_name}
                            </Typography>
                        </Box>
                    </Box>
                </Box>
                <Button variant="outlined" startIcon={<EditIcon />}>
                    Edit Machine
                </Button>
            </Box>

            <Grid container spacing={3}>
                {/* Left Column: Machine Info & Config */}
                <Grid item xs={12} md={4}>
                    <Card sx={{ p: 3, mb: 3, borderRadius: 3 }}>
                        <Typography variant="h6" gutterBottom fontWeight={600}>
                            Machine Configuration
                        </Typography>
                        <Divider sx={{ mb: 2 }} />

                        <Grid container spacing={2}>
                            <Grid item xs={12}>
                                <Typography variant="caption" color="text.secondary">Category</Typography>
                                <Typography variant="body1">{machine.category_name || '-'}</Typography>
                            </Grid>
                            <Grid item xs={12}>
                                <Typography variant="caption" color="text.secondary">Subcategory</Typography>
                                <Typography variant="body1">{machine.subcategory_name || '-'}</Typography>
                            </Grid>
                            <Grid item xs={12}>
                                <Typography variant="caption" color="text.secondary">Machine Type</Typography>
                                <Typography variant="body1">{machine.machine_type || 'Standard'}</Typography>
                            </Grid>
                            <Grid item xs={12}>
                                <Typography variant="caption" color="text.secondary">Size Changeover</Typography>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <Chip
                                        label={machine.size_changeover_applicable ? 'Applicable' : 'Not Applicable'}
                                        color={machine.size_changeover_applicable ? 'success' : 'default'}
                                        size="small"
                                    />
                                    {machine.size_changeover_applicable && (
                                        <Typography variant="body2">
                                            ₹{machine.size_changeover_incentive} (Rate)
                                        </Typography>
                                    )}
                                </Box>
                            </Grid>
                            {machine.notes && (
                                <Grid item xs={12}>
                                    <Typography variant="caption" color="text.secondary">Notes</Typography>
                                    <Typography variant="body2" sx={{ bgcolor: 'slate.50', p: 1, borderRadius: 1 }}>
                                        {machine.notes}
                                    </Typography>
                                </Grid>
                            )}
                        </Grid>
                    </Card>
                </Grid>

                {/* Right Column: Incentive Schemes & Slabs */}
                {/* Right Column: Incentive Schemes & Slabs */}
                <Grid item xs={12} md={8}>
                    {machine.schemes && machine.schemes.length > 0 ? (
                        machine.schemes.map((scheme) => (
                            <Card key={scheme.id} sx={{ p: 3, mb: 3, borderRadius: 3, position: 'relative' }}>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                                    <Box>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                            <Typography variant="h6" fontWeight={600} color="primary.main">
                                                {scheme.scheme_name}
                                            </Typography>
                                            {scheme.is_active && <Chip label="Active" size="small" color="success" />}
                                        </Box>
                                        <Typography variant="body2" color="text.secondary">
                                            Type: {scheme.scheme_type} | Mode: {scheme.calculation_mode}
                                        </Typography>
                                    </Box>
                                    <Button
                                        size="small"
                                        startIcon={<AddIcon />}
                                        variant="dashed"
                                        onClick={() => handleAddVariant(scheme)}
                                    >
                                        Add Variant
                                    </Button>
                                </Box>

                                {/* Variants Loop */}
                                {scheme.variants && scheme.variants.length > 0 ? (
                                    scheme.variants.map((variant) => (
                                        <Box key={variant.id} sx={{ mb: 3 }}>
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1, bgcolor: 'slate.50', p: 1, borderRadius: 1 }}>
                                                <Typography variant="subtitle2" fontWeight={600}>
                                                    Variant: {variant.variant_name}
                                                </Typography>
                                                <Button size="small" startIcon={<AddIcon />} onClick={() => handleAddSlab(scheme, variant)}>
                                                    Add Slab
                                                </Button>
                                            </Box>

                                            <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
                                                <Table size="small">
                                                    <TableHead sx={{ bgcolor: 'slate.50' }}>
                                                        <TableRow>
                                                            <TableCell>Slab #</TableCell>
                                                            <TableCell>Range (From - To)</TableCell>
                                                            <TableCell align="right">Rate</TableCell>
                                                            <TableCell align="right">Unit</TableCell>
                                                            <TableCell align="right">Actions</TableCell>
                                                        </TableRow>
                                                    </TableHead>
                                                    <TableBody>
                                                        {variant.slabs && variant.slabs.length > 0 ? (
                                                            variant.slabs.map((slab) => (
                                                                <TableRow key={slab.id}>
                                                                    <TableCell sx={{ fontWeight: 600 }}>{slab.slab_order}</TableCell>
                                                                    <TableCell>
                                                                        {slab.from_qty} - {slab.to_qty || '∞'}
                                                                    </TableCell>
                                                                    <TableCell align="right" sx={{ color: 'success.main', fontWeight: 600 }}>
                                                                        ₹{slab.rate_value}
                                                                    </TableCell>
                                                                    <TableCell align="right">
                                                                        {slab.rate_unit}
                                                                    </TableCell>
                                                                    <TableCell align="right">
                                                                        <IconButton size="small" color="primary" onClick={() => handleEditSlab(scheme, variant, slab)}>
                                                                            <EditIcon fontSize="small" />
                                                                        </IconButton>
                                                                        <IconButton size="small" color="error" onClick={() => handleDeleteSlab(slab.id)}>
                                                                            <DeleteIcon fontSize="small" />
                                                                        </IconButton>
                                                                    </TableCell>
                                                                </TableRow>
                                                            ))
                                                        ) : (
                                                            <TableRow>
                                                                <TableCell colSpan={5} align="center">No slabs</TableCell>
                                                            </TableRow>
                                                        )}
                                                    </TableBody>
                                                </Table>
                                            </TableContainer>
                                        </Box>
                                    ))
                                ) : (
                                    <Typography variant="body2" color="error">No variants found.</Typography>
                                )}
                            </Card>
                        ))
                    ) : (
                        <Card sx={{ p: 4, textAlign: 'center', borderRadius: 3 }}>
                            <Typography variant="h6" color="text.secondary" gutterBottom>
                                No Incentive Schemes Found
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                                This machine doesn't have any incentive schemes configured yet.
                            </Typography>
                            <Button variant="contained" startIcon={<AddIcon />}>
                                Create Scheme
                            </Button>
                        </Card>
                    )}
                </Grid>
            </Grid>

            {/* Assessment/Edit Slab Dialog */}
            <Dialog open={openSlabDialog} onClose={() => setOpenSlabDialog(false)} maxWidth="sm" fullWidth>
                <DialogTitle>{editingSlab ? 'Edit Incentive Slab' : 'Add New Slab'}</DialogTitle>
                <DialogContent dividers>
                    <Grid container spacing={2}>
                        <Grid item xs={6}>
                            <TextField
                                label="Slab Number"
                                type="number"
                                fullWidth
                                value={slabForm.slab_number}
                                onChange={(e) => setSlabForm({ ...slabForm, slab_number: e.target.value })}
                            />
                        </Grid>
                        <Grid item xs={6}>
                            <TextField
                                label="Incentive Rate (₹)"
                                type="number"
                                fullWidth
                                required
                                value={slabForm.incentive_rate}
                                onChange={(e) => setSlabForm({ ...slabForm, incentive_rate: e.target.value })}
                                InputProps={{
                                    startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                                }}
                            />
                        </Grid>

                        <Grid item xs={12}>
                            <Typography variant="subtitle2" gutterBottom sx={{ mt: 1 }}>Production Range</Typography>
                        </Grid>
                        <Grid item xs={6}>
                            <TextField
                                label="Min Production"
                                type="number"
                                fullWidth
                                value={slabForm.production_min}
                                onChange={(e) => setSlabForm({ ...slabForm, production_min: e.target.value })}
                            />
                        </Grid>
                        <Grid item xs={6}>
                            <TextField
                                label="Max Production (Leave empty for ∞)"
                                type="number"
                                fullWidth
                                value={slabForm.production_max}
                                onChange={(e) => setSlabForm({ ...slabForm, production_max: e.target.value })}
                                placeholder="Max"
                            />
                        </Grid>

                        <Grid item xs={12}>
                            <Typography variant="subtitle2" gutterBottom sx={{ mt: 1 }}>Diameter Range (Optional)</Typography>
                        </Grid>
                        <Grid item xs={6}>
                            <TextField
                                label="Min Diameter (mm)"
                                type="number"
                                fullWidth
                                value={slabForm.diameter_min}
                                onChange={(e) => setSlabForm({ ...slabForm, diameter_min: e.target.value })}
                            />
                        </Grid>
                        <Grid item xs={6}>
                            <TextField
                                label="Max Diameter (mm)"
                                type="number"
                                fullWidth
                                value={slabForm.diameter_max}
                                onChange={(e) => setSlabForm({ ...slabForm, diameter_max: e.target.value })}
                            />
                        </Grid>

                        <Grid item xs={12}>
                            <TextField
                                label="Description"
                                fullWidth
                                multiline
                                rows={2}
                                value={slabForm.description}
                                onChange={(e) => setSlabForm({ ...slabForm, description: e.target.value })}
                            />
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenSlabDialog(false)}>Cancel</Button>
                    <Button variant="contained" onClick={handleSaveSlab}>Save Slab</Button>
                </DialogActions>
            </Dialog>

            {/* Add Variant Dialog */}
            <Dialog open={openVariantDialog} onClose={() => setOpenVariantDialog(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Add New Variant</DialogTitle>
                <DialogContent dividers>
                    <Grid container spacing={2}>
                        <Grid item xs={12}>
                            <TextField
                                label="Variant Name (e.g. 0-25mm, Standard)"
                                fullWidth
                                value={variantForm.variant_name}
                                onChange={(e) => setVariantForm({ ...variantForm, variant_name: e.target.value })}
                            />
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenVariantDialog(false)}>Cancel</Button>
                    <Button variant="contained" onClick={handleSaveVariant}>Save Variant</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default MachineDetails;
