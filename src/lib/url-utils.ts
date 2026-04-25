const urlRegex = /(https?:\/\/[^\s]+)/g;

export const extractUrls = (text: string): string[] => {
    const matches = text.match(urlRegex);
    return matches ? [...new Set(matches)] : [];
};

