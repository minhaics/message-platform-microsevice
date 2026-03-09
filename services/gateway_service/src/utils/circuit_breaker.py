import time
import asyncio
from enum import Enum
from typing import Callable, Any, Dict

class CircuitState(Enum):
    CLOSED = "CLOSED"      # Normal operation
    OPEN = "OPEN"          # Fault detected - Fast fail
    HALF_OPEN = "HALF_OPEN" # Testing if service recovered

class CircuitBreaker:
    def __init__(
        self, 
        name: str, 
        failure_threshold: int = 5, 
        recovery_timeout: int = 30,
        expected_exception: Exception = Exception
    ):
        self.name = name
        self.failure_threshold = failure_threshold
        self.recovery_timeout = recovery_timeout
        self.expected_exception = expected_exception
        
        self.state = CircuitState.CLOSED
        self.failures = 0
        self.last_failure_time = 0

    async def call(self, func: Callable, *args, **kwargs) -> Any:
        if self.state == CircuitState.OPEN:
            if time.time() - self.last_failure_time > self.recovery_timeout:
                print(f"🔄 Circuit [{self.name}] entering HALF_OPEN state...")
                self.state = CircuitState.HALF_OPEN
            else:
                raise Exception(f"🚨 Circuit [{self.name}] is OPEN. Fast-failing request.")

        try:
            result = await func(*args, **kwargs)
            
            # If successful in HALF_OPEN, reset the circuit
            if self.state == CircuitState.HALF_OPEN:
                print(f"✅ Circuit [{self.name}] RECOVERED. Closing circuit.")
                self.reset()
            
            return result
        except self.expected_exception as e:
            self.failures += 1
            self.last_failure_time = time.time()
            
            if self.failures >= self.failure_threshold:
                print(f"🔴 Circuit [{self.name}] OPENED due to {self.failures} consecutive failures.")
                self.state = CircuitState.OPEN
            
            raise e

    def reset(self):
        self.state = CircuitState.CLOSED
        self.failures = 0
        self.last_failure_time = 0

# Registry to manage circuit breakers for different services
class CircuitBreakerRegistry:
    def __init__(self):
        self.breakers: Dict[str, CircuitBreaker] = {}

    def get_breaker(self, service_name: str) -> CircuitBreaker:
        if service_name not in self.breakers:
            self.breakers[service_name] = CircuitBreaker(service_name)
        return self.breakers[service_name]

registry = CircuitBreakerRegistry()
