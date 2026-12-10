import LogRocket from 'logrocket';
import setupLogRocketReact from 'logrocket-react';
import {LOGROCKET_ID } from '../constants/env_variables';

class Logrocket {
    is_initialized = false;
    /**
     * Initializes LogRocket for error tracking.
     * Should be called in the main entry file (e.g., main.jsx).
     */
    static init() {
        if(LOGROCKET_ID){
            LogRocket.init(LOGROCKET_ID);
            setupLogRocketReact(LogRocket);
            Logrocket.is_initialized = true;
        }else{
            console.warn("LogRocket is not initialized in non-production environment.");
        }
    }

    /**
     * Logs an error to LogRocket.
     * @param id - The location ID.
     * @param email - The user's email.
     * @param location_name - The name of the location.
     * @param plan - The user's plan name
     */
    static addLogData(id, email, location_name, plan) {
        if (Logrocket.is_initialized) {
            LogRocket.identify(id, {
                email: email,
                name: `${location_name} - ${plan}`,
                plan: plan,
            });
        }
    }
}

export default Logrocket;