import { CreateLocationDto, LocationEntity, UpdateLocationDto } from "./location.dto";

export const mockLocation: LocationEntity = {
  id: 1,
  address: "934 Koelpin Oval",
  city: "Silver Spring",
  country: "Norway",
  lat: -77.4925,
  lng: -72.1182,
  timezone: "Europe/Warsaw",
  createdAt: new Date(),
  updatedAt: new Date()
};

export const mockCreateLocation: CreateLocationDto = {
  address: "934 Koelpin Oval",
  city: "Silver Spring",
  country: "Poland",
  lat: -77.4925,
  lng: -72.1182,
  timezone: "Europe/Warsaw"
};

export const mockUpdateLocation: UpdateLocationDto = {
  city: "London"
};
