
import * as THREE from "three";

export class WeaponAttachmentSystem {
    constructor(options = {}) {
        this.weapons = new Map();

        this.attachmentTypes = {
            scope: {
                name: "Scope",
                effects: {
                    zoom: 1.8,
                    recoil: 0
                }
            },

            redDot: {
                name: "Red Dot Sight",
                effects: {
                    zoom: 1.25,
                    recoil: 0
                }
            },

            suppressor: {
                name: "Suppressor",
                effects: {
                    soundReduction: 0.65,
                    damageMultiplier: 0.97
                }
            },

            grip: {
                name: "Vertical Grip",
                effects: {
                    recoilReduction: 0.25
                }
            },

            extendedMagazine: {
                name: "Extended Magazine",
                effects: {
                    magazineMultiplier: 1.5
                }
            },

            compensator: {
                name: "Compensator",
                effects: {
                    recoilReduction: 0.18
                }
            }
        };

        this.mountPoints = options.mountPoints ?? {};
    }

    registerWeapon(weaponId, weaponGroup) {
        if (!weaponId || !weaponGroup?.isObject3D) {
            throw new Error("Valid weapon ID and THREE.Group required.");
        }

        this.weapons.set(weaponId, {
            group: weaponGroup,
            attachments: new Map(),
            effects: {
                zoom: 1,
                soundReduction: 0,
                damageMultiplier: 1,
                recoilReduction: 0,
                magazineMultiplier: 1
            }
        });
    }

    attach(weaponId, attachmentType, model, mountName) {
        const weapon = this.weapons.get(weaponId);
        const definition = this.attachmentTypes[attachmentType];

        if (!weapon || !definition) {
            return false;
        }

        const mount = this.mountPoints[mountName];

        if (!mount || !mount.isObject3D) {
            console.warn(`Missing mount point: ${mountName}`);
            return false;
        }

        if (weapon.attachments.has(attachmentType)) {
            this.detach(weaponId, attachmentType);
        }

        if (!model?.isObject3D) {
            return false;
        }

        mount.add(model);

        weapon.attachments.set(attachmentType, {
            model,
            definition
        });

        this.recalculateEffects(weaponId);

        return true;
    }

    detach(weaponId, attachmentType) {
        const weapon = this.weapons.get(weaponId);

        if (!weapon) return false;

        const attachment = weapon.attachments.get(attachmentType);

        if (!attachment) return false;

        if (attachment.model.parent) {
            attachment.model.parent.remove(attachment.model);
        }

        weapon.attachments.delete(attachmentType);

        this.recalculateEffects(weaponId);

        return true;
    }

    recalculateEffects(weaponId) {
        const weapon = this.weapons.get(weaponId);

        if (!weapon) return;

        const effects = {
            zoom: 1,
            soundReduction: 0,
            damageMultiplier: 1,
            recoilReduction: 0,
            magazineMultiplier: 1
        };

        for (const attachment of weapon.attachments.values()) {
            const values = attachment.definition.effects;

            if (values.zoom) {
                effects.zoom *= values.zoom;
            }

            if (values.soundReduction) {
                effects.soundReduction = Math.max(
                    effects.soundReduction,
                    values.soundReduction
                );
            }

            if (values.damageMultiplier) {
                effects.damageMultiplier *= values.damageMultiplier;
            }

            if (values.recoilReduction) {
                effects.recoilReduction = Math.min(
                    0.8,
                    effects.recoilReduction + values.recoilReduction
                );
            }

            if (values.magazineMultiplier) {
                effects.magazineMultiplier *= values.magazineMultiplier;
            }
        }

        weapon.effects = effects;
    }

    getEffects(weaponId) {
        const weapon = this.weapons.get(weaponId);

        return weapon ? { ...weapon.effects } : null;
    }

    getAttachments(weaponId) {
        const weapon = this.weapons.get(weaponId);

        if (!weapon) return [];

        return Array.from(weapon.attachments.entries()).map(
            ([type, attachment]) => ({
                type,
                name: attachment.definition.name
            })
        );
    }

    removeWeapon(weaponId) {
        const weapon = this.weapons.get(weaponId);

        if (!weapon) return;

        for (const attachment of weapon.attachments.values()) {
            if (attachment.model.parent) {
                attachment.model.parent.remove(attachment.model);
            }
        }

        weapon.attachments.clear();
        this.weapons.delete(weaponId);
    }

    dispose() {
        for (const weaponId of this.weapons.keys()) {
            this.removeWeapon(weaponId);
        }

        this.mountPoints = {};
    }
}
