import { Crisp } from "crisp-sdk-web";
import {CRISP_ID} from '../constants/env_variables';

class CrispUtils {
    is_initialized = false;
    /**
     * Initializes LogRocket for error tracking.
     * Should be called in the main entry file (e.g., main.jsx).
     */
    static init() {
        if(CRISP_ID){
            Crisp.configure(CRISP_ID,{
                autoload: true,
            });
            CrispUtils.is_initialized = true;
        }else{
            console.warn("Crisp is not initialized.");
        }
    }

    /**
     * Logs an error to LogRocket.
     * @param id - The location ID.
     * @param email - The user's email.
     * @param location_name - The name of the location.
     * @param plan - The user's plan name
     */
    static addCrispData(id, email, location_name, plan) {
        if (CrispUtils.is_initialized) {
            Crisp.user.setEmail(email);
            Crisp.user.setNickname(location_name);
            Crisp.session.setData({
                location: location_name,
                plan: plan,
            });
        }
    }
}

export default CrispUtils;
// Usage: Call Crisp.init() in your main entry file (e.g., main.jsx) to initialize Crisp