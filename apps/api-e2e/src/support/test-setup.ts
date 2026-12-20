import axios from 'axios';

axios.defaults.baseURL = process.env.API_BASE_URL;
axios.defaults.validateStatus = () => true;
