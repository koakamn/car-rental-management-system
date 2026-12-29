package com.example.service;

import com.example.entity.User;
import com.example.entity.Vehicle;
import com.example.entity.VehicleAvailability;
import com.example.exception.BadRequestException;
import com.example.exception.ConflictException;
import com.example.exception.NotFoundException;
import com.example.repository.BookingRepository;
import com.example.repository.DriverRepository;
import com.example.repository.VehicleRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class VehicleService {
    private final VehicleRepository vehicleRepository;
    private final BookingRepository bookingRepository;
    private final DriverRepository driverRepository;

    @Autowired
    public VehicleService(VehicleRepository vehicleRepository, BookingRepository bookingRepository, DriverRepository driverRepository) {
        this.vehicleRepository = vehicleRepository;
        this.bookingRepository = bookingRepository;
        this.driverRepository = driverRepository;
    }

    public Vehicle getVehicle(long id) {
        return vehicleRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Vehicle with id:" + id + " not found"));
    }

    public List<Vehicle> getAllVehicles() {
        return vehicleRepository.findAll();
    }

    public Vehicle createVehicle(String registrationNumber, String modelNumber) {
        if ((registrationNumber != null && !registrationNumber.isBlank())
                && (modelNumber != null && !modelNumber.isBlank())) {
            Vehicle vehicle = new Vehicle(registrationNumber, modelNumber, VehicleAvailability.AVAILABLE);
            return vehicleRepository.save(vehicle);
        } else {
            throw new BadRequestException("Data should not be empty");
        }
    }

    public Vehicle updateVehicle(long id, String registrationNumber, String modelNumber) {
        Vehicle vehicle = getVehicle(id);
        if (registrationNumber != null && !registrationNumber.isBlank()) {
            vehicle.setRegistrationNumber(registrationNumber);
        }
        if (modelNumber != null && !modelNumber.isBlank()) {
            vehicle.setModelNumber(modelNumber);
        }
        return vehicleRepository.save(vehicle);
    }

    public void deleteVehicle(long id) {
        Vehicle vehicle = getVehicle(id);
        if (vehicle.getAvailability() == VehicleAvailability.NON_AVAILABLE) {
            throw new ConflictException("Vehicle is not available for removing");
        }
        if (bookingRepository.existsByVehicleId(id)) {
            throw new ConflictException("Cannot delete vehicle: it has existing bookings");
        }
        if (driverRepository.existsByVehicleId(id)) {
            throw new ConflictException("Cannot delete vehicle: it is assigned to a driver");
        }
        vehicleRepository.delete(vehicle);
    }

    public boolean checkAvailability(long id) {
        Vehicle vehicle = getVehicle(id);
        return vehicle.getAvailability() == VehicleAvailability.AVAILABLE;
    }

    public void markAsRented(long id) {
        Vehicle vehicle = getVehicle(id);
        if (vehicle.getAvailability() == VehicleAvailability.NON_AVAILABLE)
            throw new ConflictException("Vehicle is with id " + id + " not available");
        vehicle.setAvailability(VehicleAvailability.NON_AVAILABLE);
        vehicleRepository.save(vehicle);
    }

    public void markAsAvailable(long id) {
        Vehicle vehicle = getVehicle(id);
        vehicle.setAvailability(VehicleAvailability.AVAILABLE);
        vehicleRepository.save(vehicle);
    }
}