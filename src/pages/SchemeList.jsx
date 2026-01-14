import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from '../api/axios';
import {
    Box,
    Card,
    CardContent,
    Typography,
    Button,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    Chip,
    IconButton,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    MenuItem,
    Grid,
    Alert
} from '@mui/material';
import {
    Add as AddIcon,
    Edit as EditIcon,
    History as HistoryIcon,
    Visibility as ViewIcon,
    Upload as UploadIcon
} from '@mui/icons-material';

const SchemeList = () => {
    const navigate = useNavigate();
    const [schemes, setSchemes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [openDialog, setOpenDialog] = useState(false);

    // Hierarchical selections
    const [divisions, setDivisions] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [sections, setSections] = useState([]);
    const [machines, setMachines] = useState([]);

    const [selectedDivision, setSelectedDivision] = useState('');
    const [selectedDepartment, setSelectedDepartment] = useState('');
    const [selectedSection, setSelectedSection] = useState('');

    const [newScheme, setNewScheme] = useState({
        machine_id: '',
        scheme_name: ''
    });

    useEffect(() => {
        fetchSchemes();
        fetchDivisions();
    }, []);

    const fetchSchemes = async () => {
        try {
            const response = await axios.get('/api/schemes');
            setSchemes(response.data.data || []);
            setLoading(false);
        } catch (err) {
            setError('Failed to fetch schemes');
            setLoading(false);
        }
    };

    const fetchDivisions = async () => {
        try {
            const response = await axios.get('/api/master/divisions');
            setDivisions(response.data.data || []);
        } catch (err) {
            console.error('Failed to fetch divisions:', err);
        }
    };

    const handleDivisionChange = async (val) => {
        setSelectedDivision(val);
        setSelectedDepartment('');
        setSelectedSection('');
        setNewScheme({ ...newScheme, machine_id: '' });
        setDepartments([]);
        setSections([]);
        setMachines([]);

        if (val) {
            try {
                const res = await axios.get(`/api/master/departments/${val}`);
                if (res.data.success) setDepartments(res.data.data);
            } catch (err) {
                console.error('Failed to fetch departments:', err);
            }
        }
    };

    const handleDepartmentChange = async (val) => {
        setSelectedDepartment(val);
        setSelectedSection('');
        setNewScheme({ ...newScheme, machine_id: '' });
        setSections([]);
        setMachines([]);

        if (val) {
            try {
                const res = await axios.get(`/api/master/sections/${val}`);
                if (res.data.success) setSections(res.data.data);
            } catch (err) {
                console.error('Failed to fetch sections:', err);
            }
        }
    };

    const handleSectionChange = async (val) => {
        setSelectedSection(val);
        setNewScheme({ ...newScheme, machine_id: '' });
        setMachines([]);

        if (val) {
            try {
                const res = await axios.get(`/api/master/machines/${val}`);
                if (res.data.success) setMachines(res.data.data);
            } catch (err) {
                console.error('Failed to fetch machines:', err);
            }
        }
    };

    const handleCreateScheme = async () => {
        try {
            await axios.post('/api/schemes', newScheme);
            setOpenDialog(false);
            setNewScheme({ machine_id: '', scheme_name: '' });
            fetchSchemes();
        } catch (err) {
            setError('Failed to create scheme');
        }
    };

    const getStateColor = (state) => {
        const colors = {
            DRAFT: 'default',
            VALIDATED: 'info',
            ACTIVE: 'success',
            ARCHIVED: 'error'
        };
        return colors[state] || 'default';
    };

    return (
        <Box sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
                <Typography variant="h4">Incentive Schemes</Typography>
                <Box>
                    <Button
                        variant="outlined"
                        startIcon={<UploadIcon />}
                        onClick={() => navigate('/schemes/bulk-upload')}
                        sx={{ mr: 2 }}
                    >
                        Bulk Upload
                    </Button>
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => setOpenDialog(true)}
                    >
                        Create Scheme
                    </Button>
                </Box>
            </Box>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    {error}
                </Alert>
            )}

            <TableContainer component={Paper}>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell>Machine</TableCell>
                            <TableCell>Scheme Name</TableCell>
                            <TableCell>Versions</TableCell>
                            <TableCell>Active Version</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell align="right">Actions</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {schemes.map((scheme) => (
                            <TableRow key={scheme.id}>
                                <TableCell>
                                    <Typography variant="body2" fontWeight="bold">
                                        {scheme.machine_name}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        {scheme.machine_code}
                                    </Typography>
                                </TableCell>
                                <TableCell>{scheme.scheme_name}</TableCell>
                                <TableCell>
                                    <Chip label={`${scheme.version_count || 0} versions`} size="small" />
                                </TableCell>
                                <TableCell>
                                    {scheme.active_version_id ? (
                                        <Chip label="Active" color="success" size="small" />
                                    ) : (
                                        <Chip label="No Active Version" color="default" size="small" />
                                    )}
                                </TableCell>
                                <TableCell>
                                    <Chip
                                        label={scheme.status}
                                        color={scheme.status === 'ACTIVE' ? 'success' : 'default'}
                                        size="small"
                                    />
                                </TableCell>
                                <TableCell align="right">
                                    <IconButton
                                        size="small"
                                        onClick={() => navigate(`/schemes/${scheme.id}/versions`)}
                                        title="Version History"
                                    >
                                        <HistoryIcon />
                                    </IconButton>
                                    <IconButton
                                        size="small"
                                        onClick={() => navigate(`/schemes/${scheme.id}/edit`)}
                                        title="Edit Scheme"
                                    >
                                        <EditIcon />
                                    </IconButton>
                                    <IconButton
                                        size="small"
                                        onClick={() => navigate(`/schemes/${scheme.id}/view`)}
                                        title="View Details"
                                    >
                                        <ViewIcon />
                                    </IconButton>
                                </TableCell>
                            </TableRow>
                        ))}
                        {schemes.length === 0 && !loading && (
                            <TableRow>
                                <TableCell colSpan={6} align="center">
                                    <Typography variant="body2" color="text.secondary" sx={{ py: 4 }}>
                                        No schemes found. Create your first scheme to get started.
                                    </Typography>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            {/* Create Scheme Dialog */}
            <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Create New Scheme</DialogTitle>
                <DialogContent>
                    <Grid container spacing={2} sx={{ mt: 1 }}>
                        <Grid item xs={12}>
                            <TextField
                                select
                                fullWidth
                                label="Machine"
                                value={newScheme.machine_id}
                                onChange={(e) => setNewScheme({ ...newScheme, machine_id: e.target.value })}
                                required
                            >
                                {machines.map((machine) => (
                                    <MenuItem key={machine.id} value={machine.id}>
                                        {machine.name} ({machine.code})
                                    </MenuItem>
                                ))}
                            </TextField>
                        </Grid>
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Scheme Name"
                                value={newScheme.scheme_name}
                                onChange={(e) => setNewScheme({ ...newScheme, scheme_name: e.target.value })}
                                placeholder="e.g., Cable Production Incentive 2026"
                                required
                            />
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
                    <Button
                        onClick={handleCreateScheme}
                        variant="contained"
                        disabled={!newScheme.machine_id || !newScheme.scheme_name}
                    >
                        Create & Configure
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default SchemeList;
