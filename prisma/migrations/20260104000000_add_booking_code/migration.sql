ALTER TABLE `bookings`
    ADD COLUMN `bookingCode` VARCHAR(20) NULL,
    ADD UNIQUE INDEX `bookings_bookingCode_key` (`bookingCode`);

UPDATE `bookings`
SET `bookingCode` = CONCAT('BK-', LPAD(`id`, 5, '0'))
WHERE `bookingCode` IS NULL;
