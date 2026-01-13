import React, { useState, useEffect } from 'react';
import {
    Box,
    Card,
    Typography,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Button,
    TextField,
    InputAdornment,
    Chip,
    IconButton,
    Tooltip,
    Grid,
    MenuItem,
    Select,
    FormControl,
    InputLabel,
    CircularProgress
} from '@mui/material';
import {
    Search as SearchIcon,
    Add as AddIcon,
    Visibility as ViewIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    FilterList as FilterIcon,
    Settings as SettingsIcon,
    CheckCircle as CheckCircleIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import axios from '../api/axios';

const MachineMaster = () => {
    const navigate = useNavigate();
    const [machines, setMachines] = useState([]);
    const [filteredMachines, setFilteredMachines] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    // Filters
    const [divisions, setDivisions] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [sections, setSections] = useState([]);

    const [filters, setFilters] = useState({
        division: '',
        department: '',
        section: ''
    });

    useEffect(() => {
        fetchMachines();
        fetchDivisions();
    }, []);

    useEffect(() => {
        filterMachines();
    }, [machines, searchTerm, filters]);

    const fetchMachines = async () => {
        try {
            setLoading(true);
            const response = await axios.get('/master/machines/all');
            if (response.data.success) {
                setMachines(response.data.data);
                setFilteredMachines(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching machines:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchDivisions = async () => {
        try {
            const response = await axios.get('/master/divisions');
            if (response.data.success) {
                setDivisions(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching divisions:', error);
        }
    };

    const handleDivisionChange = async (divisionId) => {
        setFilters(prev => ({ ...prev, division: divisionId, department: '', section: '' }));
        setDepartments([]);
        setSections([]);

        if (divisionId) {
            try {
                const response = await axios.get(`/master/departments/${divisionId}`);
                if (response.data.success) {
                    setDepartments(response.data.data);
                }
            } catch (error) {
                console.error('Error fetching departments:', error);
            }
        }
    };

    const handleDepartmentChange = async (departmentId) => {
        setFilters(prev => ({ ...prev, department: departmentId, section: '' }));
        setSections([]);

        if (departmentId) {
            try {
                const response = await axios.get(`/master/sections/${departmentId}`);
                if (response.data.success) {
                    setSections(response.data.data);
                }
            } catch (error) {
                console.error('Error fetching sections:', error);
            }
        }
    };

    const filterMachines = () => {
        let result = [...machines];

        // Search text
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            result = result.filter(m =>
                m.name.toLowerCase().includes(term) ||
                m.code.toLowerCase().includes(term) ||
                (m.machine_type && m.machine_type.toLowerCase().includes(term))
            );
        }

        // Dropdown filters
        if (filters.division) {
            result = result.filter(m => m.division_id === filters.division);
        }
        if (filters.department) {
            result = result.filter(m => m.department_id === filters.department);
        }
        if (filters.section) {
            result = result.filter(m => m.section_id === filters.section);
        }

        setFilteredMachines(result);
    };

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
                <Box>
                    <Typography variant="h4" color="text.primary" gutterBottom>
                        Machine Master
                    </Typography>
                    <Typography variant="body1" color="text.secondary">
                        Manage machines, specifications, and incentive settings
                    </Typography>
                </Box>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => navigate('/masters/machines/new')}
                    sx={{ bgcolor: 'primary.main', '&:hover': { bgcolor: 'primary.dark' } }}
                >
                    Add Machine
                </Button>
            </Box>

            {/* Filters Card */}
            <Card sx={{ p: 3, mb: 4, borderRadius: 3 }}>
                <Grid container spacing={3} alignItems="center">
                    <Grid item xs={12} md={4}>
                        <TextField
                            fullWidth
                            placeholder="Search machines..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <SearchIcon color="action" />
                                    </InputAdornment>
                                ),
                            }}
                            size="small"
                        />
                    </Grid>
                    <Grid item xs={12} md={2}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Division</InputLabel>
                            <Select
                                value={filters.division}
                                label="Division"
                                onChange={(e) => handleDivisionChange(e.target.value)}
                            >
                                <MenuItem value=""><em>All</em></MenuItem>
                                {divisions.map(d => (
                                    <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={12} md={2}>
                        <FormControl fullWidth size="small" disabled={!filters.division}>
                            <InputLabel>Department</InputLabel>
                            <Select
                                value={filters.department}
                                label="Department"
                                onChange={(e) => handleDepartmentChange(e.target.value)}
                            >
                                <MenuItem value=""><em>All</em></MenuItem>
                                {departments.map(d => (
                                    <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={12} md={2}>
                        <FormControl fullWidth size="small" disabled={!filters.department}>
                            <InputLabel>Section</InputLabel>
                            <Select
                                value={filters.section}
                                label="Section"
                                onChange={(e) => setFilters({ ...filters, section: e.target.value })}
                            >
                                <MenuItem value=""><em>All</em></MenuItem>
                                {sections.map(s => (
                                    <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={12} md={2} sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <Chip
                            label={`${filteredMachines.length} Machines`}
                            color="primary"
                            variant="outlined"
                            sx={{ fontWeight: 600 }}
                        />
                    </Grid>
                </Grid>
            </Card>

            {/* Machines Table */}
            <TableContainer component={Card} sx={{ borderRadius: 3, overflow: 'hidden' }}>
                <Table>
                    <TableHead sx={{ bgcolor: 'slate.50' }}>
                        <TableRow>
                            <TableCell>Machine Info</TableCell>
                            <TableCell>Category</TableCell>
                            <TableCell>Department / Section</TableCell>
                            <TableCell>Schemes</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell align="right">Actions</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {filteredMachines.length > 0 ? (
                            filteredMachines.map((machine) => (
                                <TableRow key={machine.id} hover>
                                    <TableCell>
                                        <Box>
                                            <Typography variant="subtitle2" fontWeight={600}>
                                                {machine.name}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                {machine.code} • {machine.machine_type || 'General'}
                                            </Typography>
                                        </Box>
                                    </TableCell>
                                    <TableCell>
                                        {machine.category_name ? (
                                            <Chip
                                                label={machine.category_name}
                                                size="small"
                                                sx={{
                                                    bgcolor: 'indigo.50',
                                                    color: 'indigo.700',
                                                    fontWeight: 500
                                                }}
                                            />
                                        ) : (
                                            <Typography variant="caption" color="text.disabled">
                                                -
                                            </Typography>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Typography variant="body2">{machine.department_name}</Typography>
                                        <Typography variant="caption" color="text.secondary">
                                            {machine.section_name}
                                        </Typography>
                                    </TableCell>
                                    <TableCell>
                                        {machine.scheme_count > 0 ? (
                                            <Chip
                                                icon={<CheckCircleIcon sx={{ fontSize: '1rem !important' }} />}
                                                label={`${machine.scheme_count} Active`}
                                                size="small"
                                                color="success"
                                                variant="outlined"
                                            />
                                        ) : (
                                            <Chip
                                                label="No Schemes"
                                                size="small"
                                                color="warning"
                                                variant="outlined"
                                            />
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Chip
                                            label="Active"
                                            size="small"
                                            color="success"
                                            sx={{ height: 24 }}
                                        />
                                    </TableCell>
                                    <TableCell align="right">
                                        <Tooltip title="View Details & Slabs">
                                            <IconButton
                                                size="small"
                                                color="primary"
                                                onClick={() => navigate(`/masters/machines/details/${machine.id}`)}
                                                sx={{ mr: 1 }}
                                            >
                                                <ViewIcon fontSize="small" />
                                            </IconButton>
                                        </Tooltip>
                                        {/* <IconButton size="small" color="default">
                                            <EditIcon fontSize="small" />
                                        </IconButton> */}
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                                    <Typography color="text.secondary">
                                        No machines found matching your filters.
                                    </Typography>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>
        </Box>
    );
};

export default MachineMaster;
