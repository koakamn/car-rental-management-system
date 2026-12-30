package com.example.controller;

import com.example.entity.Vehicle;
import com.example.service.VehicleService;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/vehicles")
public class VehicleController {
    private final VehicleService vehicleService;

    public VehicleController(VehicleService vehicleService) {
        this.vehicleService = vehicleService;
    }

    @PostMapping
    public ResponseEntity<Vehicle> createVehicle(
            @RequestParam
            @NotBlank(message = "Registration number cannot be empty")
            @Size(max = 20, message = "Registration number must be up to 20 characters")
            String registrationNumber,
            @RequestParam
            @NotBlank(message = "Model number cannot be empty")
            @Size(max = 50, message = "Model number must be up to 50 characters")
            String modelNumber) {
        Vehicle createdVehicle = vehicleService.createVehicle(registrationNumber, modelNumber);
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(createdVehicle);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Vehicle> getVehicle(@PathVariable @Positive(message = "Vehicle id must be positive") long id) {
        Vehicle vehicle = vehicleService.getVehicle(id);
        return ResponseEntity.ok(vehicle);
    }

    @GetMapping
    public ResponseEntity<List<Vehicle>> getAllVehicles(){
        List<Vehicle> vehicles = vehicleService.getAllVehicles();
        return ResponseEntity.ok(vehicles);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Vehicle> updateVehicle(
            @PathVariable @Positive(message = "Vehicle id must be positive") long id,
            @RequestParam(required = false)
            @Pattern(regexp = ".*\\S.*", flags = Pattern.Flag.DOTALL, message = "Registration number cannot be blank")
            @Size(max = 20, message = "Registration number must be up to 20 characters")
            String registrationNumber,
            @RequestParam(required = false)
            @Pattern(regexp = ".*\\S.*", flags = Pattern.Flag.DOTALL, message = "Model number cannot be blank")
            @Size(max = 50, message = "Model number must be up to 50 characters")
            String modelNumber) {
        Vehicle updatedVehicle = vehicleService.updateVehicle(id, registrationNumber, modelNumber);
        return ResponseEntity.ok(updatedVehicle);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteVehicle(@PathVariable @Positive(message = "Vehicle id must be positive") long id) {
        vehicleService.deleteVehicle(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/availability")
    public ResponseEntity<Boolean> checkAvailability(@PathVariable @Positive(message = "Vehicle id must be positive") long id) {
        boolean isAvailable = vehicleService.checkAvailability(id);
        return ResponseEntity.ok(isAvailable);
    }
}
