import React, { useState, useEffect } from 'react';
import {
    Box,
    Card,
    Typography,
    Grid,
    TextField,
    Button,
    MenuItem,
    Select,
    FormControl,
    InputLabel,
    Alert,
    Divider,
    Paper,
    Stepper,
    Step,
    StepLabel,
    CircularProgress,
    InputAdornment,
    Checkbox,
    FormControlLabel,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogContentText,
    DialogActions,
    Chip
} from '@mui/material';
import {
    Calculate as CalculateIcon,
    Send as SendIcon,
    Refresh as RefreshIcon,
    CheckCircle as CheckCircleIcon
} from '@mui/icons-material';
import axios from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const IncentiveCalculation = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [activeStep, setActiveStep] = useState(0);
    const [loading, setLoading] = useState(false);

    // Master Lists
    const [divisions, setDivisions] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [sections, setSections] = useState([]);
    const [machines, setMachines] = useState([]);
    const [employees, setEmployees] = useState([]);

    // Selections
    const [selectedDivision, setSelectedDivision] = useState('');
    const [selectedDepartment, setSelectedDepartment] = useState('');
    const [selectedSection, setSelectedSection] = useState('');
    const [selectedMachine, setSelectedMachine] = useState('');

    // Machine & Scheme Details
    const [machineDetails, setMachineDetails] = useState(null);
    const [activeScheme, setActiveScheme] = useState(null);

    // Form Data
    const [formData, setFormData] = useState({
        productionDate: new Date().toISOString().split('T')[0],
        shift: 'A', // A, B, C, G
        employeeId: '',
        quantity: '',
        diameter: '',
        drumsCompleted: '',
        sizeChangeDone: false,
        faultsRepaired: ''
    });

    // Calculation Result
    const [calculationResult, setCalculationResult] = useState(null);
    const [submitDialogOpen, setSubmitDialogOpen] = useState(false);

    useEffect(() => {
        fetchDivisions();
        fetchEmployees();
    }, []);

    const fetchDivisions = async () => {
        try {
            const res = await axios.get('/master/divisions');
            if (res.data.success) setDivisions(res.data.data);
        } catch (error) {
            console.error('Error fetching divisions:', error);
        }
    };

    const fetchEmployees = async () => {
        try {
            const res = await axios.get('/master/employees');
            if (res.data.success) setEmployees(res.data.data);
        } catch (error) {
            console.error('Error fetching employees:', error);
        }
    };

    const handleDivisionChange = async (val) => {
        setSelectedDivision(val);
        setSelectedDepartment('');
        setSelectedSection('');
        setSelectedMachine('');
        setDepartments([]);
        setSections([]);
        setMachines([]);

        if (val) {
            const res = await axios.get(`/master/departments/${val}`);
            if (res.data.success) setDepartments(res.data.data);
        }
    };

    const handleDepartmentChange = async (val) => {
        setSelectedDepartment(val);
        setSelectedSection('');
        setSelectedMachine('');
        setSections([]);
        setMachines([]);

        if (val) {
            const res = await axios.get(`/master/sections/${val}`);
            if (res.data.success) setSections(res.data.data);
        }
    };

    const handleSectionChange = async (val) => {
        setSelectedSection(val);
        setSelectedMachine('');
        setMachines([]);

        if (val) {
            const res = await axios.get(`/master/machines/${val}`);
            if (res.data.success) setMachines(res.data.data);
        }
    };

    // Variant State
    const [variants, setVariants] = useState([]);
    const [selectedVariant, setSelectedVariant] = useState('');

    const handleMachineChange = async (val) => {
        setSelectedMachine(val);
        setMachineDetails(null);
        setActiveScheme(null);
        setCalculationResult(null);
        setVariants([]);
        setSelectedVariant('');

        if (val) {
            setLoading(true);
            try {
                // Get machine + scheme details
                const res = await axios.get(`/master/machines/details/${val}`);
                if (res.data.success) {
                    const data = res.data.data;
                    setMachineDetails(data);

                    // Check for active schemes
                    if (data.schemes && data.schemes.length > 0) {
                        const scheme = data.schemes[0]; // Logic for multiple schemes? Currently specific to one active.
                        setActiveScheme(scheme);
                        setVariants(scheme.variants || []);

                        // Auto-select if only one variant
                        if (scheme.variants && scheme.variants.length === 1) {
                            setSelectedVariant(scheme.variants[0].id);
                        }

                        setActiveStep(1);
                    } else {
                        alert('No active scheme found for this machine');
                    }
                }
            } catch (error) {
                console.error('Error fetching scheme:', error);
                setMachineDetails({ id: val, name: machines.find(m => m.id === val)?.name });
            } finally {
                setLoading(false);
            }
        }
    };

    const handleCalculate = async () => {
        if (!selectedMachine || !formData.quantity || !selectedVariant) return;

        setLoading(true);
        try {
            const payload = {
                machine_id: selectedMachine,
                variant_id: selectedVariant,
                produced_qty: formData.quantity,
                drums_completed: formData.drumsCompleted,
                size_changeovers: formData.sizeChangeDone ? 1 : 0,
                faults_repaired: formData.faultsRepaired || 0
            };

            const res = await axios.post('/production/calculate-preview', payload);
            setCalculationResult(res.data);
            setActiveStep(2); // Move to results step
        } catch (error) {
            console.error('Calculation error:', error);
            alert('Failed to calculate incentive: ' + (error.response?.data?.message || 'Server Error'));
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async () => {
        setLoading(true);
        try {
            const payload = {
                machine_id: selectedMachine,
                variant_id: selectedVariant,
                date: formData.productionDate,
                shift: formData.shift,
                operator_ids: [formData.employeeId],
                produced_qty: formData.quantity,
                workers_count: 1, // Default for now
                hours_run: 8, // Default
                size_changeovers: formData.sizeChangeDone ? 1 : 0,
                faults_repaired: formData.faultsRepaired || 0
            };

            const res = await axios.post('/production/entry', payload);
            if (res.data.success) {
                setSubmitDialogOpen(false);
                alert(`Production Entry #${res.data.entryId} submitted successfully!`);
                navigate('/dashboard');
            }
        } catch (error) {
            console.error('Submission error:', error);
            alert('Failed to submit production entry: ' + (error.response?.data?.message || 'Unknown error'));
        } finally {
            setLoading(false);
        }
    };

    const steps = ['Select Machine', 'Enter Production & Calculate', 'Review & Submit'];

    return (
        <Box>
            <Typography variant="h4" gutterBottom fontWeight={700}>
                Incentive Calculation
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
                Calculate and submit incentive entries with real-time preview.
            </Typography>

            <Stepper activeStep={activeStep} sx={{ mb: 5 }}>
                {steps.map((label) => (
                    <Step key={label}>
                        <StepLabel>{label}</StepLabel>
                    </Step>
                ))}
            </Stepper>

            <Grid container spacing={3}>
                {/* Configuration Panel */}
                <Grid item xs={12} md={4}>
                    <Card sx={{ p: 3, height: '100%' }}>
                        <Typography variant="h6" gutterBottom fontWeight={600}>
                            Machine Selection
                        </Typography>
                        <Divider sx={{ mb: 2 }} />

                        <Grid container spacing={2}>
                            <Grid item xs={12}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Division</InputLabel>
                                    <Select
                                        value={selectedDivision}
                                        label="Division"
                                        onChange={(e) => handleDivisionChange(e.target.value)}
                                        disabled={activeStep > 0}
                                    >
                                        {divisions.map(d => <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>)}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item xs={12}>
                                <FormControl fullWidth size="small" disabled={!selectedDivision || activeStep > 0}>
                                    <InputLabel>Department</InputLabel>
                                    <Select
                                        value={selectedDepartment}
                                        label="Department"
                                        onChange={(e) => handleDepartmentChange(e.target.value)}
                                    >
                                        {departments.map(d => <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>)}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item xs={12}>
                                <FormControl fullWidth size="small" disabled={!selectedDepartment || activeStep > 0}>
                                    <InputLabel>Section</InputLabel>
                                    <Select
                                        value={selectedSection}
                                        label="Section"
                                        onChange={(e) => handleSectionChange(e.target.value)}
                                    >
                                        {sections.map(s => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item xs={12}>
                                <FormControl fullWidth size="small" disabled={!selectedSection || activeStep > 0}>
                                    <InputLabel>Machine</InputLabel>
                                    <Select
                                        value={selectedMachine}
                                        label="Machine"
                                        onChange={(e) => handleMachineChange(e.target.value)}
                                    >
                                        {machines.map(m => <MenuItem key={m.id} value={m.id}>{m.name}</MenuItem>)}
                                    </Select>
                                </FormControl>
                            </Grid>
                        </Grid>

                        {activeStep > 0 && (
                            <Button
                                variant="outlined"
                                fullWidth
                                sx={{ mt: 3 }}
                                onClick={() => { setActiveStep(0); setCalculationResult(null); }}
                            >
                                Change Selection
                            </Button>
                        )}
                    </Card>
                </Grid>

                {/* Input & Results Panel */}
                <Grid item xs={12} md={8}>
                    {activeStep >= 1 && activeScheme ? (
                        <Card sx={{ p: 3 }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                                <Typography variant="h6" fontWeight={600} color="primary">
                                    {machineDetails?.machine_name}
                                </Typography>
                                <Chip label={activeScheme.scheme_type === 'diameter_based' ? 'Diameter Based' : 'Quantity Based'} size="small" />
                            </Box>

                            <Grid container spacing={2}>
                                <Grid item xs={12} md={6}>
                                    <TextField
                                        label="Production Date"
                                        type="date"
                                        fullWidth
                                        size="small"
                                        InputLabelProps={{ shrink: true }}
                                        value={formData.productionDate}
                                        onChange={(e) => setFormData({ ...formData, productionDate: e.target.value })}
                                        disabled={activeStep === 2}
                                    />
                                </Grid>
                                <Grid item xs={12} md={6}>
                                    <FormControl fullWidth size="small" disabled={activeStep === 2}>
                                        <InputLabel>Shift</InputLabel>
                                        <Select
                                            value={formData.shift}
                                            label="Shift"
                                            onChange={(e) => setFormData({ ...formData, shift: e.target.value })}
                                        >
                                            <MenuItem value="A">Shift A</MenuItem>
                                            <MenuItem value="B">Shift B</MenuItem>
                                            <MenuItem value="C">Shift C</MenuItem>
                                            <MenuItem value="G">General</MenuItem>
                                        </Select>
                                    </FormControl>
                                </Grid>
                                <Grid item xs={12}>
                                    <FormControl fullWidth size="small" disabled={activeStep === 2}>
                                        <InputLabel>Employee (Operator)</InputLabel>
                                        <Select
                                            value={formData.employeeId}
                                            label="Employee (Operator)"
                                            onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                                        >
                                            {employees.map(emp => (
                                                <MenuItem key={emp.id} value={emp.id}>
                                                    {emp.full_name} ({emp.employee_code})
                                                </MenuItem>
                                            ))}
                                        </Select>
                                    </FormControl>
                                </Grid>

                                <Grid item xs={12} md={6}>
                                    <TextField
                                        label="Production Quantity"
                                        type="number"
                                        fullWidth
                                        required
                                        InputProps={{ endAdornment: <InputAdornment position="end">mtr</InputAdornment> }}
                                        value={formData.quantity}
                                        onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                                        disabled={activeStep === 2}
                                    />
                                </Grid>

                                <Grid item xs={12} md={6}>
                                    <FormControl fullWidth size="small" disabled={activeStep === 2}>
                                        <InputLabel>Variant / Group</InputLabel>
                                        <Select
                                            value={selectedVariant}
                                            label="Variant / Group"
                                            onChange={(e) => setSelectedVariant(e.target.value)}
                                        >
                                            {variants.map(v => (
                                                <MenuItem key={v.id} value={v.id}>
                                                    {v.variant_name}
                                                </MenuItem>
                                            ))}
                                        </Select>
                                    </FormControl>
                                </Grid>

                                <Grid item xs={12} md={6}>
                                    <TextField
                                        label="Drums Completed"
                                        type="number"
                                        fullWidth
                                        value={formData.drumsCompleted}
                                        onChange={(e) => setFormData({ ...formData, drumsCompleted: e.target.value })}
                                        disabled={activeStep === 2}
                                    />
                                </Grid>

                                <Grid item xs={12} md={6} sx={{ display: 'flex', alignItems: 'center' }}>
                                    {activeScheme.size_changeover_applicable ? (
                                        <FormControlLabel
                                            control={
                                                <Checkbox
                                                    checked={formData.sizeChangeDone}
                                                    onChange={(e) => setFormData({ ...formData, sizeChangeDone: e.target.checked })}
                                                    disabled={activeStep === 2}
                                                />
                                            }
                                            label={`Size Change Done (+₹${activeScheme.size_changeover_incentive})`}
                                        />
                                    ) : (
                                        <Typography variant="caption" color="text.secondary">
                                            Size changeover not applicable for this machine
                                        </Typography>
                                    )}
                                </Grid>

                                <Grid item xs={12} md={6}>
                                    <TextField
                                        label="Faults Repaired"
                                        type="number"
                                        fullWidth
                                        value={formData.faultsRepaired}
                                        onChange={(e) => setFormData({ ...formData, faultsRepaired: e.target.value })}
                                        disabled={activeStep === 2}
                                    />
                                </Grid>
                            </Grid>

                            {/* Actions or Results */}
                            <Box sx={{ mt: 3 }}>
                                {activeStep === 1 && (
                                    <Button
                                        variant="contained"
                                        fullWidth
                                        size="large"
                                        startIcon={<CalculateIcon />}
                                        onClick={handleCalculate}
                                        disabled={!formData.quantity || !formData.employeeId || (activeScheme.scheme_type === 'diameter_based' && !formData.diameter)}
                                    >
                                        Calculate Incentive
                                    </Button>
                                )}
                            </Box>

                            {/* Calculation Results Display */}
                            {calculationResult && (
                                <Box sx={{ mt: 4, bgcolor: 'slate.50', p: 3, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                                    <Typography variant="h6" gutterBottom fontWeight={600}>Calculation Result</Typography>

                                    {calculationResult.success ? (
                                        <>
                                            <Grid container spacing={2} sx={{ mb: 2 }}>
                                                <Grid item xs={6} md={3}>
                                                    <Typography variant="caption" color="text.secondary">Base Incentive</Typography>
                                                    <Typography variant="subtitle1">₹{calculationResult.baseIncentive}</Typography>
                                                </Grid>
                                                <Grid item xs={6} md={3}>
                                                    <Typography variant="caption" color="text.secondary">Size Change</Typography>
                                                    <Typography variant="subtitle1">₹{calculationResult.sizeChangeIncentive}</Typography>
                                                </Grid>
                                                <Grid item xs={12} md={6}>
                                                    <Typography variant="caption" color="text.secondary">Total Incentive</Typography>
                                                    <Typography variant="h5" color="success.main" fontWeight={700}>
                                                        ₹{calculationResult.totalIncentive}
                                                    </Typography>
                                                </Grid>
                                            </Grid>

                                            <Card variant="outlined">
                                                <TableContainer>
                                                    <Table size="small">
                                                        <TableHead sx={{ bgcolor: 'background.paper' }}>
                                                            <TableRow>
                                                                <TableCell>Slab</TableCell>
                                                                <TableCell>Range</TableCell>
                                                                <TableCell align="right">Rate</TableCell>
                                                                <TableCell align="right">Qty Applied</TableCell>
                                                                <TableCell align="right">Amount</TableCell>
                                                            </TableRow>
                                                        </TableHead>
                                                        <TableBody>
                                                            {calculationResult.slabBreakdown.map((breakdown, idx) => (
                                                                <TableRow key={idx}>
                                                                    <TableCell>{breakdown.slabNumber} <Typography variant="caption" display="block">{breakdown.description}</Typography></TableCell>
                                                                    <TableCell>{breakdown.productionRange}</TableCell>
                                                                    <TableCell align="right">₹{breakdown.rate}</TableCell>
                                                                    <TableCell align="right">{breakdown.appliedQuantity}</TableCell>
                                                                    <TableCell align="right" sx={{ fontWeight: 600 }}>₹{breakdown.incentiveAmount.toFixed(2)}</TableCell>
                                                                </TableRow>
                                                            ))}
                                                        </TableBody>
                                                    </Table>
                                                </TableContainer>
                                            </Card>

                                            <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
                                                <Button
                                                    variant="outlined"
                                                    onClick={() => { setActiveStep(1); setCalculationResult(null); }}
                                                    fullWidth
                                                >
                                                    Recalculate
                                                </Button>
                                                <Button
                                                    variant="contained"
                                                    color="success"
                                                    startIcon={<SendIcon />}
                                                    onClick={() => setSubmitDialogOpen(true)}
                                                    fullWidth
                                                >
                                                    Submit Entry
                                                </Button>
                                            </Box>
                                        </>
                                    ) : (
                                        <Alert severity="warning">{calculationResult.message}</Alert>
                                    )}
                                </Box>
                            )}
                        </Card>
                    ) : (
                        activeStep === 1 && (
                            <Alert severity="info">Please select a machine to begin calculation.</Alert>
                        )
                    )}
                </Grid>
            </Grid>

            {/* Submit Confirmation Dialog */}
            <Dialog open={submitDialogOpen} onClose={() => setSubmitDialogOpen(false)}>
                <DialogTitle>Confirm Submission</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        Are you sure you want to submit this production entry?
                        <br /><br />
                        <strong>Total Incentive: ₹{calculationResult?.totalIncentive}</strong>
                        <br />
                        Employee: {employees.find(e => e.id === formData.employeeId)?.full_name}
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setSubmitDialogOpen(false)}>Cancel</Button>
                    <Button onClick={handleSubmit} variant="contained" color="success" autoFocus>
                        Confirm Submit
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default IncentiveCalculation;
