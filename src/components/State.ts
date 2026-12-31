import { ErrorCode } from "../constants/errors";
import { hideClass } from "../utils/hideClass";

export class State {
  name: string;

  static {
    hideClass(this);
  }

  constructor(name: string) {
    this.name = name;
    if (!this.name) throw new Error(ErrorCode.INVALID_STATE_NAME);
  }
}
