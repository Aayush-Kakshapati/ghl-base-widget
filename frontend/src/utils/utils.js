// Short billing-interval suffix for a plan's price (e.g. "/mo", "/yr", "").
export const billingPeriodLabel = (subscriptionType) => {
    switch (subscriptionType) {
        case "monthly":
            return "/mo";
        case "yearly":
            return "/yr";
        default:
            return "";
    }
};

export const timeAgo = (date) => {
    const diff = Date.now() - new Date(date).getTime();
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    if (days > 0) {
        return `${days} day${days > 1 ? "s" : ""} ago`;
    }
    if (hours > 0) {
        return `${hours} hour${hours > 1 ? "s" : ""} ago`;
    }
    if (minutes > 0) {
        return `${minutes} minute${minutes > 1 ? "s" : ""} ago`;
    }
    if (seconds > 0) {
        return `${seconds} second${seconds > 1 ? "s" : ""} ago`;
    }
    return "Just now";
};

export const toTitleCase = (str) => {
    if (!str) {
        return ""; // Handle empty or null strings
    }
    return str
        .toLowerCase() // Convert the entire string to lowercase first
        .split(' ')    // Split the string into an array of words
        .map(word => { // Iterate over each word
            if (word.length === 0) {
                return ""; // Handle empty words (e.g., multiple spaces)
            }
            return word.charAt(0).toUpperCase() + word.slice(1); // Capitalize first letter and append rest
        })
        .join(' ');    // Join the words back into a single string
}

export const truncateText = (text, maxLength = 20) => {
    if (!text) {
        return "";
    }
    return text.length > maxLength ? text.slice(0, maxLength) + "..." : text;
}



const getReferrer = () => {
    var referrer = document.referrer;
    if (!referrer || !referrer.includes('app.')) {
        referrer = 'https://app.gohighlevel.com/';
    }
    if(referrer.endsWith('/')) {
        // remove the trailing slash
        referrer = referrer.slice(0, -1);
    }
    return referrer;
}

const openUrlInNewTab = (url) => {
    if (!url) return;
    try {
        window.open(url, '_blank', 'noopener,noreferrer');
    } catch (error) {
        console.error('Error opening URL in new tab:', error);
    }
}

// Open the GHL upgrade plans page in a new tab
export const openGhlUpgradePlansPage = (plan_upgrade_url) => {
    if (!plan_upgrade_url) return null;
    const referrer = getReferrer();
    const upgradePlansUrl = `${referrer}/${plan_upgrade_url}`;
    openUrlInNewTab(upgradePlansUrl);
}