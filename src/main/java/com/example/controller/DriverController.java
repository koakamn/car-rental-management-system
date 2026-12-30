package com.example.controller;

import com.example.entity.Driver;
import com.example.service.DriverService;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/drivers")
public class DriverController {
    private final DriverService driverService;

    public DriverController(DriverService driverService) {
        this.driverService = driverService;
    }

    @GetMapping("/{id}")
    public ResponseEntity<Driver> getDriver(@PathVariable @Positive(message = "Driver id must be positive") long id) {
        Driver driver = driverService.getDriver(id);
        return ResponseEntity.ok(driver);
    }

    @GetMapping
    public ResponseEntity<List<Driver>> getAllDrivers(){
        List<Driver> drivers = driverService.getAllDrivers();
        return ResponseEntity.ok(drivers);
    }

    @PostMapping
    public ResponseEntity<Driver> createDriver(
            @RequestParam
            @NotBlank(message = "Name cannot be empty")
            @Size(max = 20, message = "Name must be up to 20 characters")
            String name,
            @RequestParam
            @NotBlank(message = "Contact number cannot be empty")
            @Size(max = 12, message = "Contact number must be up to 12 characters")
            String contactNumber,
            @RequestParam
            @Min(value = 18, message = "Driver age must be at least 18")
            int age,
            @RequestParam
            @NotBlank(message = "Residence cannot be empty")
            @Size(max = 50, message = "Residence must be up to 50 characters")
            String residence,
            @RequestParam
            @NotBlank(message = "Driver license number cannot be empty")
            @Size(max = 30, message = "Driver license number must be up to 30 characters")
            String driverLicenseNumber) {
        Driver createdDriver = driverService.createDriver(name, contactNumber, age, residence, driverLicenseNumber);
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(createdDriver);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Driver> updateDriver(
            @PathVariable @Positive(message = "Driver id must be positive") long id,
            @RequestParam(required = false)
            @Pattern(regexp = ".*\\S.*", flags = Pattern.Flag.DOTALL, message = "Contact number cannot be blank")
            @Size(max = 12, message = "Contact number must be up to 12 characters")
            String contactNumber,
            @RequestParam(required = false)
            @Pattern(regexp = ".*\\S.*", flags = Pattern.Flag.DOTALL, message = "Residence cannot be blank")
            @Size(max = 50, message = "Residence must be up to 50 characters")
            String residence,
            @RequestParam(required = false)
            @Pattern(regexp = ".*\\S.*", flags = Pattern.Flag.DOTALL, message = "Driver license number cannot be blank")
            @Size(max = 30, message = "Driver license number must be up to 30 characters")
            String driverLicenseNumber) {
        Driver updatedDriver = driverService.updateDriver(id, contactNumber, residence, driverLicenseNumber);
        return ResponseEntity.ok(updatedDriver);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDriver(@PathVariable @Positive(message = "Driver id must be positive") long id) {
        driverService.deleteDriver(id);
        return ResponseEntity
                .noContent()
                .build();
    }

    @GetMapping("/{id}/availability")
    public ResponseEntity<Boolean> getAvailability(@PathVariable @Positive(message = "Driver id must be positive") long id) {
        boolean isAvailable = driverService.isDriverAvailable(id);
        return ResponseEntity.ok(isAvailable);
    }

    @GetMapping("/fee")
    public ResponseEntity<Double> getDriverFee(@RequestParam @Positive(message = "Rental days must be greater than 0") int rentalDays) {
        double driverFee = driverService.calculateDriverFee(rentalDays);
        return ResponseEntity.ok(driverFee);
    }
}
