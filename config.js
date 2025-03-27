// Configuration settings that can be adjusted by the user
export default {
    // Cat generation settings
    numberOfCats: 3,
    catMinWidth: 120,
    catMaxWidth: 180,
    
    // Cat prompts for variety
    catPrompts: [
        "cartoon cat with white background, cute, adorable, simple",
        "playful kitten with white background, simple, friendly, cartoon style",
        "fluffy cat with white background, cartoon style, simple, adorable",
        "siamese cat with white background, cartoon style, simple",
        "tabby cat with white background, cartoon style, simple, cute"
    ],
    
    // Movement settings
    catMovementSpeed: 3.5,
    catBounciness: 0.8,
    catMovementInterval: 2000, // milliseconds between random movements
    collisionDistance: 60, // minimum distance between cats
    
    // Interaction settings
    petAnimationDuration: 500, // milliseconds
    toyAttractionDistance: 150, // pixels
    
    // Scene settings
    sceneBoundaryPadding: 20 // pixels from edge
};