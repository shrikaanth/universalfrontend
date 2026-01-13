import React, { useState, useEffect } from 'react';
import {
    Box,
    Card,
    Grid,
    TextField,
    Button,
    Typography,
    MenuItem,
    FormControlLabel,
    Switch,
    Breadcrumbs,
    Link,
    Alert,
    CircularProgress
} from '@mui/material';
import {
    Save as SaveIcon,
    ArrowBack as ArrowBackIcon,
    NavigateNext as NavigateNextIcon
} from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';
import axios from '../api/axios';

const MachineForm = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const isEdit = Boolean(id);

    const [loading, setLoading] = useState(false);
    const [initialLoading, setInitialLoading] = useState(isEdit);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);

    // Dropdown data
    const [divisions, setDivisions] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [sections, setSections] = useState([]);
    const [categories, setCategories] = useState([]);
    const [subcategories, setSubcategories] = useState([]);

    const [formData, setFormData] = useState({
        division_id: '',
        department_id: '',
        section_id: '',
        category_id: '',
        subcategory_id: '',
        name: '',
        code: '',
        machine_type: '',
        size_changeover_applicable: false,
        size_changeover_incentive: '',
        size_changeover_time_hours: '',
        notes: ''
    });

    useEffect(() => {
        fetchDropdowns();
        if (isEdit) {
            fetchMachineDetails();
        }
    }, [id]);

    const fetchDropdowns = async () => {
        try {
            const [divRes, catRes] = await Promise.all([
                axios.get('/master/divisions'),
                axios.get('/master/categories')
            ]);
            setDivisions(divRes.data.data);
            setCategories(catRes.data.data);
        } catch (err) {
            console.error('Error loading dropdowns:', err);
        }
    };

    const fetchMachineDetails = async () => {
        try {
            const response = await axios.get(`/master/machines/details/${id}`);
            if (response.data.success) {
                const m = response.data.data;
                // Fetch dependent dropdowns
                if (m.division_id) handleDivisionChange(m.division_id, true);
                if (m.department_id) handleDepartmentChange(m.department_id, true);
                if (m.category_id) handleCategoryChange(m.category_id, true);

                setFormData({
                    division_id: m.division_id || '',
                    department_id: m.department_id || '',
                    section_id: m.section_id || '',
                    category_id: m.category_id || '',
                    subcategory_id: m.subcategory_id || '',
                    name: m.name,
                    code: m.code,
                    machine_type: m.machine_type || '',
                    size_changeover_applicable: Boolean(m.size_changeover_applicable),
                    size_changeover_incentive: m.size_changeover_incentive || '',
                    size_changeover_time_hours: m.size_changeover_time_hours || '',
                    notes: m.notes || ''
                });
            }
        } catch (err) {
            setError('Failed to load machine details');
        } finally {
            setInitialLoading(false);
        }
    };

    const handleDivisionChange = async (divId, preserveChild = false) => {
        if (!preserveChild) {
            setFormData(prev => ({ ...prev, division_id: divId, department_id: '', section_id: '' }));
            setDepartments([]);
            setSections([]);
        }
        if (divId) {
            try {
                const res = await axios.get(`/master/departments/${divId}`);
                setDepartments(res.data.data);
            } catch (err) {
                console.error(err);
            }
        }
    };

    const handleDepartmentChange = async (deptId, preserveChild = false) => {
        if (!preserveChild) {
            setFormData(prev => ({ ...prev, department_id: deptId, section_id: '' }));
            setSections([]);
        }
        if (deptId) {
            try {
                const res = await axios.get(`/master/sections/${deptId}`);
                setSections(res.data.data);
            } catch (err) {
                console.error(err);
            }
        }
    };

    const handleCategoryChange = async (catId, preserveChild = false) => {
        if (!preserveChild) {
            setFormData(prev => ({ ...prev, category_id: catId, subcategory_id: '' }));
            setSubcategories([]);
        }
        if (catId) {
            try {
                const res = await axios.get(`/master/categories/${catId}/subcategories`);
                setSubcategories(res.data.data);
            } catch (err) {
                console.error(err);
            }
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setSuccess(null);
        setLoading(true);

        try {
            const payload = {
                ...formData,
                category_id: formData.category_id || null,
                subcategory_id: formData.subcategory_id || null,
                size_changeover_incentive: formData.size_changeover_incentive || 0,
                size_changeover_time_hours: formData.size_changeover_time_hours || 0
            };

            if (isEdit) {
                await axios.put(`/master/machines/${id}`, payload);
                setSuccess('Machine updated successfully');
            } else {
                await axios.post('/master/machines', payload);
                setSuccess('Machine created successfully');
                // Reset form or navigate?
                setTimeout(() => navigate('/masters/machines'), 1500);
            }
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.message || 'Failed to save machine');
            setLoading(false);
        }
    };

    if (initialLoading) {
        return <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}><CircularProgress /></Box>;
    }

    return (
        <Box>
            <Breadcrumbs separator={<NavigateNextIcon fontSize="small" />} sx={{ mb: 3 }}>
                <Link color="inherit" href="/masters" onClick={(e) => { e.preventDefault(); navigate('/masters'); }}>
                    Masters
                </Link>
                <Link color="inherit" href="/masters/machines" onClick={(e) => { e.preventDefault(); navigate('/masters/machines'); }}>
                    Machines
                </Link>
                <Typography color="text.primary">{isEdit ? 'Edit Machine' : 'New Machine'}</Typography>
            </Breadcrumbs>

            <Box sx={{ mb: 4 }}>
                <Typography variant="h4" fontWeight={700} gutterBottom>
                    {isEdit ? `Edit Machine: ${formData.name}` : 'Add New Machine'}
                </Typography>
                <Typography color="text.secondary">
                    Configure machine details, categorization, and incentive rules.
                </Typography>
            </Box>

            {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
            {success && <Alert severity="success" sx={{ mb: 3 }}>{success}</Alert>}

            <form onSubmit={handleSubmit}>
                <Grid container spacing={3}>
                    {/* Location Details */}
                    <Grid item xs={12} md={6}>
                        <Card sx={{ p: 3, borderRadius: 3, height: '100%' }}>
                            <Typography variant="h6" gutterBottom fontWeight={600}>Location & Classification</Typography>
                            <Grid container spacing={2}>
                                <Grid item xs={12}>
                                    <TextField
                                        select
                                        fullWidth
                                        label="Division"
                                        value={formData.division_id}
                                        onChange={(e) => handleDivisionChange(e.target.value)}
                                        required
                                    >
                                        {divisions.map(d => <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>)}
                                    </TextField>
                                </Grid>
                                <Grid item xs={12}>
                                    <TextField
                                        select
                                        fullWidth
                                        label="Department"
                                        value={formData.department_id}
                                        onChange={(e) => handleDepartmentChange(e.target.value)}
                                        required
                                        disabled={!formData.division_id}
                                    >
                                        {departments.map(d => <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>)}
                                    </TextField>
                                </Grid>
                                <Grid item xs={12}>
                                    <TextField
                                        select
                                        fullWidth
                                        label="Section"
                                        value={formData.section_id}
                                        onChange={(e) => setFormData({ ...formData, section_id: e.target.value })}
                                        required
                                        disabled={!formData.department_id}
                                    >
                                        {sections.map(s => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
                                    </TextField>
                                </Grid>
                            </Grid>
                        </Card>
                    </Grid>

                    {/* Machine Details */}
                    <Grid item xs={12} md={6}>
                        <Card sx={{ p: 3, borderRadius: 3, height: '100%' }}>
                            <Typography variant="h6" gutterBottom fontWeight={600}>Machine Details</Typography>
                            <Grid container spacing={2}>
                                <Grid item xs={8}>
                                    <TextField
                                        fullWidth
                                        label="Machine Name"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        required
                                    />
                                </Grid>
                                <Grid item xs={4}>
                                    <TextField
                                        fullWidth
                                        label="Machine Code"
                                        value={formData.code}
                                        onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                                        required
                                    />
                                </Grid>
                                <Grid item xs={12}>
                                    <TextField
                                        fullWidth
                                        label="Machine Type / Model"
                                        value={formData.machine_type}
                                        onChange={(e) => setFormData({ ...formData, machine_type: e.target.value })}
                                    />
                                </Grid>
                                <Grid item xs={6}>
                                    <TextField
                                        select
                                        fullWidth
                                        label="Category"
                                        value={formData.category_id}
                                        onChange={(e) => handleCategoryChange(e.target.value)}
                                    >
                                        <MenuItem value=""><em>None</em></MenuItem>
                                        {categories.map(c => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
                                    </TextField>
                                </Grid>
                                <Grid item xs={6}>
                                    <TextField
                                        select
                                        fullWidth
                                        label="Subcategory"
                                        value={formData.subcategory_id}
                                        onChange={(e) => setFormData({ ...formData, subcategory_id: e.target.value })}
                                        disabled={!formData.category_id}
                                    >
                                        <MenuItem value=""><em>None</em></MenuItem>
                                        {subcategories.map(sc => <MenuItem key={sc.id} value={sc.id}>{sc.name}</MenuItem>)}
                                    </TextField>
                                </Grid>
                            </Grid>
                        </Card>
                    </Grid>

                    {/* Incentive Rules */}
                    <Grid item xs={12}>
                        <Card sx={{ p: 3, borderRadius: 3 }}>
                            <Typography variant="h6" gutterBottom fontWeight={600}>Legacy Incentive Settings</Typography>
                            <Grid container spacing={2} alignItems="center">
                                <Grid item xs={12} md={4}>
                                    <FormControlLabel
                                        control={
                                            <Switch
                                                checked={formData.size_changeover_applicable}
                                                onChange={(e) => setFormData({ ...formData, size_changeover_applicable: e.target.checked })}
                                            />
                                        }
                                        label="Size Changeover Bonus Applicable"
                                    />
                                </Grid>
                                <Grid item xs={12} md={4}>
                                    <TextField
                                        fullWidth
                                        type="number"
                                        label="Incentive Rate (₹)"
                                        value={formData.size_changeover_incentive}
                                        onChange={(e) => setFormData({ ...formData, size_changeover_incentive: e.target.value })}
                                        disabled={!formData.size_changeover_applicable}
                                    />
                                </Grid>
                                <Grid item xs={12} md={4}>
                                    <TextField
                                        fullWidth
                                        type="number"
                                        label="Std Time (Hours)"
                                        value={formData.size_changeover_time_hours}
                                        onChange={(e) => setFormData({ ...formData, size_changeover_time_hours: e.target.value })}
                                        disabled={!formData.size_changeover_applicable}
                                    />
                                </Grid>
                                <Grid item xs={12}>
                                    <TextField
                                        fullWidth
                                        multiline
                                        rows={2}
                                        label="Additional Notes"
                                        value={formData.notes}
                                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                    />
                                </Grid>
                            </Grid>
                        </Card>
                    </Grid>

                    {/* Actions */}
                    <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                        <Button
                            variant="outlined"
                            startIcon={<ArrowBackIcon />}
                            onClick={() => navigate('/masters/machines')}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            variant="contained"
                            startIcon={<SaveIcon />}
                            disabled={loading}
                            sx={{ minWidth: 120 }}
                        >
                            {loading ? <CircularProgress size={24} /> : 'Save Machine'}
                        </Button>
                    </Grid>
                </Grid>
            </form>
        </Box>
    );
};

export default MachineForm;
